"""Market analytics computed from deduplicated, active advertisements.

Missing salaries are never coerced to zero. Duplicate and expired
advertisements are excluded from market-demand calculations.
"""
from __future__ import annotations

import statistics
from datetime import datetime, timedelta
from typing import Any

from pymongo.database import Database

from . import db as database
from .utils import parse_date, utcnow


def _active_match(filters: dict[str, Any] | None = None) -> dict:
    filters = filters or {}
    match: dict[str, Any] = {"status": "active"}
    if filters.get("includeSynthetic") is False:
        match["isSynthetic"] = False
    if filters.get("source"):
        match["source"] = filters["source"]
    if filters.get("governorate"):
        match["governorate"] = filters["governorate"]
    if filters.get("occupationId"):
        match["occupationId"] = filters["occupationId"]
    if filters.get("experienceLevel"):
        match["experienceLevel"] = filters["experienceLevel"]
    if filters.get("contractType"):
        match["contractType"] = filters["contractType"]
    if filters.get("q"):
        needle = str(filters["q"]).strip()
        match["$or"] = [
            {"originalTitle": {"$regex": needle, "$options": "i"}},
            {"companyName": {"$regex": needle, "$options": "i"}},
        ]
    date_from = parse_date(filters.get("dateFrom"))
    date_to = parse_date(filters.get("dateTo"))
    if date_from or date_to:
        date_filter: dict[str, Any] = {}
        if date_from:
            date_filter["$gte"] = date_from
        if date_to:
            date_filter["$lte"] = date_to
        match["publishedAt"] = date_filter
    return match


def overview(db: Database | None = None, filters: dict[str, Any] | None = None) -> dict:
    db = db if db is not None else database.get_db()
    active = _active_match(filters)
    total_collected = db[database.JOBS].count_documents({})
    total = db[database.JOBS].count_documents({"status": {"$ne": "duplicate"}})
    active_count = db[database.JOBS].count_documents(active)
    duplicates = db[database.JOBS].count_documents({"status": "duplicate"})
    expired = db[database.JOBS].count_documents({"status": "expired"})
    synthetic_active = db[database.JOBS].count_documents({**active, "isSynthetic": True})
    salary_count = db[database.JOBS].count_documents({**active, "salaryMin": {"$ne": None}})
    latest = db[database.JOBS].find_one(
        {"status": "active"},
        sort=[("collectedAt", -1)],
        projection={"collectedAt": 1},
    )
    companies = db[database.JOBS].distinct(
        "companyKey", {**active, "isConfidentialCompany": {"$ne": True}}
    )
    occupations = db[database.JOBS].distinct(
        "occupationId", {**active, "occupationId": {"$ne": "unclassified"}}
    )
    skills = db[database.JOBS].distinct("skills", active)
    needs_review = db[database.JOBS].count_documents({**active, "needsReview": True})
    return {
        "totalAdvertisements": total,
        "totalCollected": total_collected,
        "activeAdvertisements": active_count,
        "duplicateAdvertisements": duplicates,
        "expiredAdvertisements": expired,
        "recruitingCompanies": len(companies),
        "identifiedOccupations": len(occupations),
        "distinctSkills": len([s for s in skills if s]),
        "syntheticAdvertisements": synthetic_active,
        "realAdvertisements": active_count - synthetic_active,
        "salaryDataCount": salary_count,
        "salaryCoverage": round(salary_count / active_count, 4) if active_count else 0,
        "needsReview": needs_review,
        "latestCollectedAt": latest.get("collectedAt") if latest else None,
        "dataMode": "mixed" if synthetic_active and active_count - synthetic_active else ("demo" if synthetic_active else "live"),
        "definition": "Counts are deduplicated advertisements, not vacancies or unique positions.",
    }


def top_occupations(db: Database | None = None, filters: dict[str, Any] | None = None, limit: int = 10) -> list[dict]:
    db = db if db is not None else database.get_db()
    active = _active_match(filters)
    pipeline = [
        {"$match": active},
        {
            "$group": {
                "_id": "$occupationId",
                "label": {"$first": "$occupationLabel"},
                "category": {"$first": "$occupationCategory"},
                "count": {"$sum": 1},
            }
        },
        {"$sort": {"count": -1, "label": 1}},
        {"$limit": max(1, min(limit, 100))},
    ]
    total = db[database.JOBS].count_documents(active)
    result = []
    for row in db[database.JOBS].aggregate(pipeline):
        result.append(
            {
                "occupationId": row["_id"],
                "label": row.get("label") or row["_id"],
                "category": row.get("category"),
                "count": row["count"],
                "percentage": round(row["count"] / total, 4) if total else 0,
                "identified": row["_id"] != "unclassified",
            }
        )
    return result


def top_skills(
    db: Database | None = None,
    filters: dict[str, Any] | None = None,
    limit: int = 10,
    category: str | None = None,
    technical_only: bool = False,
) -> list[dict]:
    db = db if db is not None else database.get_db()
    active = _active_match(filters)
    pipeline: list[dict] = [
        {"$match": active},
        {"$unwind": "$skillMatches"},
        {
            "$group": {
                "_id": "$skillMatches.slug",
                "name": {"$first": "$skillMatches.name"},
                "category": {"$first": "$skillMatches.category"},
                "technical": {"$first": "$skillMatches.technical"},
                "count": {"$sum": 1},
            }
        },
    ]
    if category:
        pipeline.append({"$match": {"category": category}})
    if technical_only:
        pipeline.append({"$match": {"technical": True}})
    pipeline += [{"$sort": {"count": -1, "name": 1}}, {"$limit": max(1, min(limit, 100))}]
    total = db[database.JOBS].count_documents(active)
    return [
        {
            "skillId": row["_id"],
            "name": row["name"],
            "category": row.get("category"),
            "technical": row.get("technical", True),
            "count": row["count"],
            "percentage": round(row["count"] / total, 4) if total else 0,
        }
        for row in db[database.JOBS].aggregate(pipeline)
    ]


def by_governorate(db: Database | None = None, filters: dict[str, Any] | None = None) -> list[dict]:
    db = db if db is not None else database.get_db()
    active = _active_match(filters)
    total = db[database.JOBS].count_documents(active)
    pipeline = [
        {"$match": active},
        {"$group": {"_id": "$governorate", "count": {"$sum": 1}}},
        {"$sort": {"count": -1, "_id": 1}},
    ]
    return [
        {
            "governorate": row["_id"] or "Unknown",
            "count": row["count"],
            "percentage": round(row["count"] / total, 4) if total else 0,
        }
        for row in db[database.JOBS].aggregate(pipeline)
    ]


def experience_levels(db: Database | None = None, filters: dict[str, Any] | None = None) -> list[dict]:
    db = db if db is not None else database.get_db()
    active = _active_match(filters)
    total = db[database.JOBS].count_documents(active)
    pipeline = [
        {"$match": active},
        {"$group": {"_id": "$experienceLevel", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    return [
        {
            "level": row["_id"] or "unspecified",
            "count": row["count"],
            "percentage": round(row["count"] / total, 4) if total else 0,
        }
        for row in db[database.JOBS].aggregate(pipeline)
    ]


def top_companies(db: Database | None = None, filters: dict[str, Any] | None = None, limit: int = 10) -> list[dict]:
    db = db if db is not None else database.get_db()
    active = {**_active_match(filters), "isConfidentialCompany": {"$ne": True}}
    pipeline = [
        {"$match": active},
        {
            "$group": {
                "_id": "$companyKey",
                "name": {"$first": "$companyName"},
                "count": {"$sum": 1},
                "latestPublishedAt": {"$max": "$publishedAt"},
                "governorates": {"$addToSet": "$governorate"},
                "occupations": {"$addToSet": "$occupationLabel"},
            }
        },
        {"$sort": {"count": -1, "name": 1}},
        {"$limit": max(1, min(limit, 100))},
    ]
    return [
        {
            "companyId": row["_id"],
            "name": row["name"],
            "count": row["count"],
            "latestPublishedAt": row.get("latestPublishedAt"),
            "governorates": [g for g in row.get("governorates", []) if g][:5],
            "occupations": [o for o in row.get("occupations", []) if o][:5],
        }
        for row in db[database.JOBS].aggregate(pipeline)
    ]


def trends(
    db: Database | None = None,
    filters: dict[str, Any] | None = None,
    granularity: str = "month",
    include_skills: bool = False,
) -> dict:
    db = db if db is not None else database.get_db()
    active = _active_match(filters)
    active = {**active, "publishedAt": {**active.get("publishedAt", {}), "$ne": None}}
    date_format = "%Y-%m" if granularity != "week" else "%G-W%V"
    pipeline = [
        {"$match": active},
        {
            "$group": {
                "_id": {"$dateToString": {"format": date_format, "date": "$publishedAt"}},
                "jobs": {"$sum": 1},
                "companies": {"$addToSet": "$companyKey"},
            }
        },
        {"$sort": {"_id": 1}},
    ]
    series = [
        {
            "period": row["_id"],
            "jobs": row["jobs"],
            "companies": len([c for c in row.get("companies", []) if c]),
        }
        for row in db[database.JOBS].aggregate(pipeline)
    ]
    result: dict[str, Any] = {"granularity": granularity, "series": series}
    if include_skills:
        top = top_skills(db, filters, limit=5, technical_only=True)
        skill_series = []
        for skill in top:
            skill_pipeline = [
                {"$match": {**active, "skills": skill["skillId"]}},
                {
                    "$group": {
                        "_id": {"$dateToString": {"format": date_format, "date": "$publishedAt"}},
                        "count": {"$sum": 1},
                    }
                },
                {"$sort": {"_id": 1}},
            ]
            skill_series.append(
                {
                    "skillId": skill["skillId"],
                    "name": skill["name"],
                    "values": [
                        {"period": row["_id"], "count": row["count"]}
                        for row in db[database.JOBS].aggregate(skill_pipeline)
                    ],
                }
            )
        result["skills"] = skill_series
    return result


def salary_stats(db: Database | None = None, filters: dict[str, Any] | None = None) -> dict:
    db = db if db is not None else database.get_db()
    active = {**_active_match(filters), "salaryMin": {"$ne": None}}
    docs = list(
        db[database.JOBS].find(
            active,
            {"salaryMin": 1, "salaryMax": 1, "currency": 1, "occupationLabel": 1},
        )
    )
    active_total = db[database.JOBS].count_documents(_active_match(filters))
    by_currency: dict[str, list[float]] = {}
    for doc in docs:
        currency = doc.get("currency") or "TND"
        values = by_currency.setdefault(currency, [])
        if doc.get("salaryMin") is not None:
            values.append(float(doc["salaryMin"]))
        if doc.get("salaryMax") is not None and doc.get("salaryMax") != doc.get("salaryMin"):
            values.append(float(doc["salaryMax"]))
    currencies = []
    for currency, values in sorted(by_currency.items()):
        if not values:
            continue
        currencies.append(
            {
                "currency": currency,
                "count": len(values),
                "min": round(min(values), 2),
                "max": round(max(values), 2),
                "average": round(sum(values) / len(values), 2),
                "median": round(statistics.median(values), 2),
                "reliable": len(values) >= 5,
            }
        )
    return {
        "advertisementsWithSalary": len(docs),
        "activeAdvertisements": active_total,
        "coverage": round(len(docs) / active_total, 4) if active_total else 0,
        "currencies": currencies,
        "note": "Missing salary data is excluded, never treated as zero. Monthly normalised values.",
    }


def capture_snapshot(db: Database | None = None, source: str = "manual", run_id: str | None = None) -> dict:
    db = db if db is not None else database.get_db()
    now = utcnow()
    snapshot = {
        "capturedAt": now,
        "period": now.date().isoformat(),
        "source": source,
        "runId": run_id,
        "totals": overview(db),
        "topOccupations": top_occupations(db, limit=20),
        "topSkills": top_skills(db, limit=30, technical_only=False),
        "governorates": by_governorate(db),
        "experienceLevels": experience_levels(db),
        "topCompanies": top_companies(db, limit=20),
        "salaryStats": salary_stats(db),
    }
    result = db[database.SNAPSHOTS].update_one(
        {"period": snapshot["period"], "source": source},
        {"$set": snapshot},
        upsert=True,
    )
    snapshot["_id"] = result.upserted_id
    return snapshot


def recent_snapshots(db: Database | None = None, limit: int = 30) -> list[dict]:
    db = db if db is not None else database.get_db()
    return list(db[database.SNAPSHOTS].find({}, {"_id": 0}).sort("capturedAt", -1).limit(limit))
