"""Seed canonical taxonomy and source metadata."""
from __future__ import annotations

from pymongo.database import Database

from . import db as database
from .sources import source_documents
from .taxonomy.occupations import seed_documents as occupation_docs
from .taxonomy.skills import seed_documents as skill_docs
from .utils import utcnow


def seed_reference_data(db: Database | None = None) -> dict:
    db = db if db is not None else database.get_db()
    database.ensure_indexes(db)
    now = utcnow()

    occupation_ops = 0
    for doc in occupation_docs():
        db[database.OCCUPATIONS].update_one(
            {"slug": doc["slug"]},
            {"$set": {**doc, "updatedAt": now}, "$setOnInsert": {"createdAt": now}},
            upsert=True,
        )
        occupation_ops += 1

    skill_ops = 0
    for doc in skill_docs():
        db[database.SKILLS].update_one(
            {"slug": doc["slug"]},
            {"$set": {**doc, "updatedAt": now}, "$setOnInsert": {"createdAt": now}},
            upsert=True,
        )
        skill_ops += 1

    source_ops = 0
    for doc in source_documents():
        update = {k: v for k, v in doc.items() if k not in {"lastRunAt", "lastStatus", "lastError", "jobsCollected"}}
        db[database.SOURCES].update_one(
            {"id": doc["id"]},
            {
                "$set": {**update, "updatedAt": now},
                "$setOnInsert": {
                    "createdAt": now,
                    "lastRunAt": None,
                    "lastStatus": "never_run",
                    "lastError": None,
                    "jobsCollected": 0,
                },
            },
            upsert=True,
        )
        source_ops += 1

    return {
        "occupations": occupation_ops,
        "skills": skill_ops,
        "sources": source_ops,
        "seededAt": now.isoformat(),
    }
