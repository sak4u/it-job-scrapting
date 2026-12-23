"""MongoDB access layer and index management."""
from __future__ import annotations

from typing import Any

from pymongo import ASCENDING, DESCENDING, MongoClient, TEXT
from pymongo.database import Database
from pymongo.errors import ConfigurationError

from .config import settings

_client: MongoClient | None = None

JOBS = "jobs"
COMPANIES = "companies"
SKILLS = "skills"
OCCUPATIONS = "occupations"
SOURCES = "sources"
SNAPSHOTS = "market_snapshots"
LOGS = "ingestion_logs"


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=5000, tz_aware=True)
    return _client


def get_db() -> Database:
    client = get_client()
    name = settings.mongo_db_name
    if not name:
        try:
            name = client.get_default_database().name
        except ConfigurationError:
            name = "jmit"
    return client[name]


def close() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None


def ping() -> bool:
    try:
        return bool(get_client().admin.command("ping").get("ok"))
    except Exception:
        return False


def ensure_indexes(db: Database | None = None) -> None:
    db = db if db is not None else get_db()
    db[JOBS].create_index([("source", ASCENDING), ("externalId", ASCENDING)], unique=True, name="uniq_source_external")
    db[JOBS].create_index("canonicalUrl", unique=True, sparse=True, name="uniq_canonical_url")
    db[JOBS].create_index("contentHash", name="content_hash")
    db[JOBS].create_index([("status", ASCENDING), ("publishedAt", DESCENDING)], name="status_published")
    db[JOBS].create_index([("occupationId", ASCENDING), ("status", ASCENDING)], name="occupation_status")
    db[JOBS].create_index([("governorate", ASCENDING), ("status", ASCENDING)], name="governorate_status")
    db[JOBS].create_index("companyId", name="company_id")
    db[JOBS].create_index("skills", name="skills_multi")
    db[JOBS].create_index("isSynthetic", name="is_synthetic")
    db[JOBS].create_index(
        [("originalTitle", TEXT), ("normalizedTitle", TEXT), ("description", TEXT), ("companyName", TEXT)],
        name="job_search",
        default_language="none",
    )
    db[COMPANIES].create_index("key", unique=True, name="uniq_company_key")
    db[COMPANIES].create_index("slug", unique=True, name="uniq_company_slug")
    db[COMPANIES].create_index("normalizedName", name="company_normalized_name")
    db[SKILLS].create_index("slug", unique=True, name="uniq_skill_slug")
    db[SKILLS].create_index([("category", ASCENDING), ("name", ASCENDING)], name="skill_category_name")
    db[OCCUPATIONS].create_index("slug", unique=True, name="uniq_occupation_slug")
    db[SOURCES].create_index("id", unique=True, name="uniq_source_id")
    db[SNAPSHOTS].create_index([("capturedAt", DESCENDING)], name="snapshot_captured")
    db[LOGS].create_index([("startedAt", DESCENDING)], name="log_started")
    db[LOGS].create_index("runId", name="log_run_id")


def collection(name: str) -> Any:
    return get_db()[name]
