"""Duplicate detection for job advertisements.

Rules are deliberately conservative:
1. same source + external id  -> same advertisement (update in place)
2. same canonical URL         -> duplicate
3. same content hash          -> duplicate
4. near-identical title + company + governorate + description -> duplicate
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import timedelta
from typing import Any

from rapidfuzz import fuzz
from pymongo.database import Database

from ..config import settings
from ..db import JOBS
from ..utils import normalize_text


@dataclass(frozen=True)
class DuplicateResult:
    kind: str  # "same_record" | "duplicate" | "new"
    existing_id: Any | None = None
    reason: str | None = None


def similarity_score(document: dict, candidate: dict) -> tuple[float, float]:
    title_score = float(fuzz.token_set_ratio(document.get("titleKey", ""), candidate.get("titleKey", "")))
    description_a = normalize_text(document.get("description", ""))[:4000]
    description_b = normalize_text(candidate.get("description", ""))[:4000]
    if not description_a or not description_b:
        description_score = 100.0 if title_score >= 98 else 0.0
    else:
        description_score = float(fuzz.token_set_ratio(description_a, description_b))
    return title_score, description_score


def is_similar_job(document: dict, candidate: dict) -> bool:
    if document.get("companyKey") != candidate.get("companyKey"):
        return False
    if document.get("governorate") != candidate.get("governorate"):
        return False
    title_score, description_score = similarity_score(document, candidate)
    return title_score >= 97.0 and description_score >= 85.0


def find_duplicate(
    db: Database,
    document: dict,
    *,
    seen_external: dict[str, Any],
    seen_url: dict[str, Any],
    seen_hash: dict[str, Any],
) -> DuplicateResult:
    source = document["source"]
    external_id = document["externalId"]
    source_key = f"{source}::{external_id}"

    if source_key in seen_external:
        return DuplicateResult("same_record", seen_external[source_key], "same_source_external_id")
    if document.get("canonicalUrl") and document["canonicalUrl"] in seen_url:
        return DuplicateResult("duplicate", seen_url[document["canonicalUrl"]], "same_canonical_url")
    if document.get("contentHash") and document["contentHash"] in seen_hash:
        return DuplicateResult("duplicate", seen_hash[document["contentHash"]], "same_content_hash")

    existing = db[JOBS].find_one({"source": source, "externalId": external_id}, {"_id": 1})
    if existing:
        return DuplicateResult("same_record", existing["_id"], "same_source_external_id")

    if document.get("canonicalUrl"):
        existing = db[JOBS].find_one({"canonicalUrl": document["canonicalUrl"]}, {"_id": 1})
        if existing:
            return DuplicateResult("duplicate", existing["_id"], "same_canonical_url")

    if document.get("contentHash"):
        existing = db[JOBS].find_one({"contentHash": document["contentHash"]}, {"_id": 1})
        if existing:
            return DuplicateResult("duplicate", existing["_id"], "same_content_hash")

    published = document.get("publishedAt")
    query: dict = {
        "companyKey": document.get("companyKey"),
        "governorate": document.get("governorate"),
        "status": "active",
    }
    if published:
        query["publishedAt"] = {
            "$gte": published - timedelta(days=7),
            "$lte": published + timedelta(days=7),
        }
    candidates = db[JOBS].find(
        query,
        {"_id": 1, "titleKey": 1, "description": 1, "companyKey": 1, "governorate": 1},
    ).limit(25)
    for candidate in candidates:
        if is_similar_job(document, candidate):
            return DuplicateResult("duplicate", candidate["_id"], "similar_posting")

    return DuplicateResult("new")


def remember(
    document: dict,
    inserted_id: Any,
    *,
    seen_external: dict[str, Any],
    seen_url: dict[str, Any],
    seen_hash: dict[str, Any],
) -> None:
    seen_external[f"{document['source']}::{document['externalId']}"] = inserted_id
    if document.get("canonicalUrl"):
        seen_url.setdefault(document["canonicalUrl"], inserted_id)
    if document.get("contentHash"):
        seen_hash.setdefault(document["contentHash"], inserted_id)
