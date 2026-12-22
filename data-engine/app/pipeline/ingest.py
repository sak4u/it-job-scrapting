"""Ingestion pipeline: validate, normalise, deduplicate, persist, snapshot."""
from __future__ import annotations

import logging
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable

from pymongo import UpdateOne
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from .. import analytics
from .. import db as database
from ..config import settings
from ..connectors.file_import import FileImportConnector
from ..connectors.registry import get_connector
from ..models import ConnectorReport, RawJob
from ..seed import seed_reference_data
from ..sources import source_documents
from ..utils import content_hash, slugify, utcnow
from .dedupe import find_duplicate, remember
from .normalize import normalize_raw_job

logger = logging.getLogger(__name__)


def _company_slug(company_key: str) -> str:
    digest = content_hash(company_key)[:8]
    return f"{slugify(company_key)[:64]}-{digest}"


def _upsert_company(db: Database, document: dict, now: datetime) -> str:
    confidential = bool(document["isConfidentialCompany"])
    company_key = "confidential" if confidential else (document["companyKey"] or "unknown")
    slug = "confidential" if confidential else _company_slug(company_key)
    name = "Confidential employer" if confidential else document["companyName"]
    db[database.COMPANIES].update_one(
        {"key": company_key},
        {
            "$set": {
                "key": company_key,
                "slug": slug,
                "name": name,
                "normalizedName": company_key,
                "isConfidential": confidential,
                "lastSeenAt": now,
                "updatedAt": now,
            },
            "$setOnInsert": {
                "createdAt": now,
                "firstSeenAt": now,
                "jobCount": 0,
            },
            "$addToSet": {
                "governorates": document["governorate"],
                "occupations": document["occupationId"],
            },
        },
        upsert=True,
    )
    return company_key


def _recompute_company_counts(db: Database) -> None:
    counts = {
        row["_id"]: row["count"]
        for row in db[database.JOBS].aggregate(
            [
                {"$match": {"status": "active", "isConfidentialCompany": {"$ne": True}}},
                {"$group": {"_id": "$companyKey", "count": {"$sum": 1}}},
            ]
        )
    }
    operations = []
    for company in db[database.COMPANIES].find({}, {"key": 1}):
        key = company.get("key")
        operations.append(
            UpdateOne({"key": key}, {"$set": {"jobCount": int(counts.get(key, 0))}})
        )
    if operations:
        db[database.COMPANIES].bulk_write(operations, ordered=False)


def _update_source_stats(db: Database, now: datetime, stats: dict, errors: list[str], source_ids: Iterable[str]) -> None:
    for source_id in set(source_ids):
        active_count = db[database.JOBS].count_documents({"source": source_id, "status": "active"})
        db[database.SOURCES].update_one(
            {"id": source_id},
            {
                "$set": {
                    "lastRunAt": now,
                    "lastStatus": "success" if not errors else "partial",
                    "lastError": ("; ".join(errors[:3])[:800] if errors else None),
                    "jobsCollected": active_count,
                    "lastStats": stats,
                    "updatedAt": now,
                },
                "$setOnInsert": {
                    "id": source_id,
                    "name": source_id,
                    "enabled": False,
                    "complianceStatus": "unknown",
                    "automatedCollectionAllowed": False,
                    "notes": "Auto-created from an imported job; compliance metadata missing.",
                    "createdAt": now,
                },
            },
            upsert=True,
        )


def ingest_raw_jobs(
    raw_jobs: list[RawJob],
    *,
    db: Database | None = None,
    run_id: str | None = None,
    triggered_by: str = "cli",
    source_label: str = "import",
    connector_report: ConnectorReport | None = None,
    capture_snapshot: bool | None = None,
) -> dict:
    db = db if db is not None else database.get_db()
    database.ensure_indexes(db)
    seed_reference_data(db)
    run_id = run_id or str(uuid.uuid4())
    started = utcnow()
    stats = {
        "fetched": len(raw_jobs),
        "inserted": 0,
        "updated": 0,
        "duplicates": 0,
        "rejected": 0,
        "needsReview": 0,
        "expired": 0,
        "companies": 0,
        "skillsLinked": 0,
    }
    errors: list[str] = []
    if connector_report and connector_report.errors:
        errors.extend(connector_report.errors)
    touched_sources: set[str] = {source_label}

    log_doc = {
        "runId": run_id,
        "source": source_label,
        "mode": triggered_by,
        "status": "running",
        "startedAt": started,
        "finishedAt": None,
        "stats": stats,
        "errors": [],
        "connector": connector_report.model_dump() if connector_report else None,
        "createdAt": started,
    }
    log_id = db[database.LOGS].insert_one(log_doc).inserted_id

    seen_external: dict[str, Any] = {}
    seen_url: dict[str, Any] = {}
    seen_hash: dict[str, Any] = {}

    for raw in raw_jobs:
        try:
            document = normalize_raw_job(raw)
        except Exception as exc:
            stats["rejected"] += 1
            errors.append(f"Rejected {getattr(raw, 'title', '?')}: {exc}")
            continue

        try:
            touched_sources.add(document["source"])
            document["companyId"] = _upsert_company(db, document, started)
            document["companyKey"] = document["companyId"]
            if not document.get("canonicalUrl"):
                document.pop("canonicalUrl", None)
            duplicate = find_duplicate(
                db,
                document,
                seen_external=seen_external,
                seen_url=seen_url,
                seen_hash=seen_hash,
            )
            now = utcnow()
            document["updatedAt"] = now
            document["collectedAt"] = now

            if duplicate.kind == "same_record" and duplicate.existing_id is not None:
                existing = db[database.JOBS].find_one(
                    {"_id": duplicate.existing_id}, {"duplicateOf": 1, "status": 1}
                ) or {}
                update_fields = {
                    k: v
                    for k, v in document.items()
                    if k not in {"_id", "createdAt", "duplicateOf", "duplicateReason"}
                }
                if not update_fields.get("canonicalUrl"):
                    update_fields.pop("canonicalUrl", None)
                if existing.get("duplicateOf"):
                    update_fields["status"] = "duplicate"
                db[database.JOBS].update_one(
                    {"_id": duplicate.existing_id},
                    {"$set": update_fields, "$setOnInsert": {"createdAt": now}},
                )
                stats["updated"] += 1
                remember(document, duplicate.existing_id, seen_external=seen_external, seen_url=seen_url, seen_hash=seen_hash)
            else:
                if duplicate.kind == "duplicate":
                    document["status"] = "duplicate"
                    document["duplicateOf"] = duplicate.existing_id
                    document["duplicateReason"] = duplicate.reason
                    if duplicate.reason == "same_canonical_url":
                        document["sourceCanonicalUrl"] = document.get("canonicalUrl")
                        document.pop("canonicalUrl", None)
                    stats["duplicates"] += 1
                else:
                    stats["inserted"] += 1

                if document["status"] == "expired":
                    stats["expired"] += 1
                if document.get("needsReview"):
                    stats["needsReview"] += 1
                stats["skillsLinked"] += len(document.get("skills", []))
                try:
                    inserted_id = db[database.JOBS].insert_one(document).inserted_id
                    remember(document, inserted_id, seen_external=seen_external, seen_url=seen_url, seen_hash=seen_hash)
                except DuplicateKeyError:
                    # A concurrent run inserted the same advertisement first.
                    existing = db[database.JOBS].find_one(
                        {"$or": [
                            {"source": document["source"], "externalId": document["externalId"]},
                            {"canonicalUrl": document.get("canonicalUrl")},
                        ]},
                        {"_id": 1},
                    )
                    if existing:
                        stats["duplicates"] += 1
                        db[database.JOBS].update_one(
                            {"_id": existing["_id"]},
                            {"$set": {"collectedAt": now, "updatedAt": now}},
                        )
                    else:
                        stats["rejected"] += 1
                        errors.append(f"Duplicate key for {document['originalTitle']}")
        except Exception as exc:
            stats["rejected"] += 1
            errors.append(f"Failed to ingest {getattr(raw, 'title', '?')}: {exc}")
            logger.exception("Ingestion failure")

    finished = utcnow()
    stats["companies"] = db[database.COMPANIES].count_documents({})
    _recompute_company_counts(db)
    _update_source_stats(db, finished, stats, errors, touched_sources)

    status = "success" if not errors and not (connector_report and connector_report.errors) else "partial"
    if stats["rejected"] == stats["fetched"] and stats["fetched"] > 0:
        status = "failed"
    log_status = status
    db[database.LOGS].update_one(
        {"_id": log_id},
        {
            "$set": {
                "finishedAt": finished,
                "status": log_status,
                "stats": stats,
                "errors": errors[:100],
                "durationMs": int((finished - started).total_seconds() * 1000),
            }
        },
    )

    snapshot = None
    should_snapshot = settings.snapshot_after_ingest if capture_snapshot is None else capture_snapshot
    if should_snapshot:
        try:
            snapshot = analytics.capture_snapshot(db, source="ingestion", run_id=run_id)
        except Exception as exc:
            logger.exception("Snapshot failed")
            errors.append(f"Snapshot failed: {exc}")

    return {
        "runId": run_id,
        "status": log_status,
        "source": source_label,
        "stats": stats,
        "errors": errors[:100],
        "snapshotCaptured": snapshot is not None,
        "connector": connector_report.model_dump() if connector_report else None,
    }


def run_source(source_id: str, limit: int | None = None, triggered_by: str = "manual") -> dict:
    if source_id not in settings.live_sources:
        return {
            "runId": None,
            "status": "skipped",
            "source": source_id,
            "stats": {},
            "errors": [f"Source '{source_id}' is disabled. Enable it in LIVE_SOURCES after reviewing compliance."],
            "snapshotCaptured": False,
        }
    connector = get_connector(source_id)
    result = connector.collect(limit=limit)
    ingestion = ingest_raw_jobs(
        result.jobs,
        triggered_by=triggered_by,
        source_label=source_id,
        connector_report=result.report,
    )
    ingestion["connector"] = result.report.model_dump()
    return ingestion


def run_enabled_sources(limit: int | None = None, triggered_by: str = "scheduler") -> list[dict]:
    results = []
    for source_id in settings.live_sources:
        try:
            results.append(run_source(source_id, limit=limit, triggered_by=triggered_by))
        except Exception as exc:
            results.append(
                {
                    "source": source_id,
                    "status": "failed",
                    "errors": [str(exc)],
                    "stats": {},
                    "snapshotCaptured": False,
                }
            )
    return results


def import_jobs(
    *,
    path: str | Path | None = None,
    content: bytes | None = None,
    filename: str | None = None,
    source: str = "csv-import",
    is_synthetic: bool | None = None,
    triggered_by: str = "manual",
) -> dict:
    connector = FileImportConnector(
        path=path,
        content=content,
        filename=filename,
        source=source,
        is_synthetic=is_synthetic,
    )
    result = connector.collect()
    return ingest_raw_jobs(
        result.jobs,
        triggered_by=triggered_by,
        source_label=source,
        connector_report=result.report,
    )


def seed_sources_only(db: Database | None = None) -> dict:
    db = db if db is not None else database.get_db()
    database.ensure_indexes(db)
    return seed_reference_data(db)


def source_docs() -> list[dict]:
    return source_documents()
