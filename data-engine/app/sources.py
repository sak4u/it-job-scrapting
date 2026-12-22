"""Source registry with explicit compliance status.

We only automate sources that publish an authorised public feed. Tanitjobs and
Keejob both advertise machine-readable `llms-full.txt` feeds regenerated every
15 minutes. ANETI is registered as unavailable: no reachable public feed was
found during the compliance review, so no automated collection is attempted.
"""
from __future__ import annotations

from datetime import date

from .config import settings

SOURCE_DEFINITIONS: tuple[dict, ...] = (
    {
        "id": "tanitjobs",
        "name": "Tanitjobs",
        "baseUrl": "https://www.tanitjobs.com",
        "feedUrl": "https://www.tanitjobs.com/llms-full.txt",
        "robotsUrl": "https://www.tanitjobs.com/robots.txt",
        "termsUrl": "https://www.tanitjobs.com/",
        "type": "public_feed",
        "complianceStatus": "authorized_public_feed",
        "automatedCollectionAllowed": True,
        "requiresReview": False,
        "lastReviewed": "2026-12-22",
        "notes": (
            "Publisher offers a public, auto-regenerated llms-full.txt feed (active offers, "
            "15-minute refresh) and Markdown detail pages. robots.txt allows public job pages. "
            "Collector only reads those feeds, respects a configurable delay, and never accesses "
            "candidate/CV or authenticated areas."
        ),
    },
    {
        "id": "keejob",
        "name": "Keejob",
        "baseUrl": "https://www.keejob.com",
        "feedUrl": "https://www.keejob.com/llms-full.txt",
        "robotsUrl": "https://www.keejob.com/robots.txt",
        "termsUrl": "https://www.keejob.com/",
        "type": "public_feed",
        "complianceStatus": "authorized_public_feed",
        "automatedCollectionAllowed": True,
        "requiresReview": False,
        "lastReviewed": "2026-12-22",
        "notes": (
            "Publisher offers a public llms-full.txt feed with one line per active offer and "
            "Markdown detail links. robots.txt allows public job pages and disallows account, "
            "application and paginated search URLs; the collector does not touch those. "
            "No candidate data is collected."
        ),
    },
    {
        "id": "aneti",
        "name": "ANETI",
        "baseUrl": "https://www.aneti.nat.tn",
        "feedUrl": None,
        "robotsUrl": "https://www.aneti.nat.tn/robots.txt",
        "termsUrl": "https://www.aneti.nat.tn/",
        "type": "unavailable",
        "complianceStatus": "unavailable",
        "automatedCollectionAllowed": False,
        "requiresReview": True,
        "lastReviewed": "2026-12-22",
        "notes": (
            "No reachable public feed/API was found during the review (DNS resolution failed for "
            "www.aneti.nat.tn from the build environment). Automated collection is disabled; a "
            "connector interface exists but returns an explicit unavailable status. Manual CSV "
            "import remains possible if an authorised export is obtained."
        ),
    },
    {
        "id": "demo-fixture",
        "name": "Synthetic demo fixtures",
        "baseUrl": None,
        "feedUrl": None,
        "robotsUrl": None,
        "termsUrl": None,
        "type": "fixture",
        "complianceStatus": "synthetic_demo_data",
        "automatedCollectionAllowed": False,
        "requiresReview": False,
        "lastReviewed": "2026-12-22",
        "notes": "Clearly labelled synthetic advertisements used to demonstrate the pipeline. Not real market data.",
    },
    {
        "id": "csv-import",
        "name": "CSV import",
        "baseUrl": None,
        "feedUrl": None,
        "robotsUrl": None,
        "termsUrl": None,
        "type": "file_import",
        "complianceStatus": "authorized_local_import",
        "automatedCollectionAllowed": False,
        "requiresReview": False,
        "lastReviewed": "2026-12-22",
        "notes": "Operator-provided CSV files. The operator is responsible for having the right to use the data.",
    },
    {
        "id": "json-import",
        "name": "JSON import",
        "baseUrl": None,
        "feedUrl": None,
        "robotsUrl": None,
        "termsUrl": None,
        "type": "file_import",
        "complianceStatus": "authorized_local_import",
        "automatedCollectionAllowed": False,
        "requiresReview": False,
        "lastReviewed": "2026-12-22",
        "notes": "Operator-provided JSON files. The operator is responsible for having the right to use the data.",
    },
)


def source_documents() -> list[dict]:
    enabled_ids = set(settings.live_sources) | {"demo-fixture", "csv-import", "json-import"}
    docs: list[dict] = []
    for definition in SOURCE_DEFINITIONS:
        doc = dict(definition)
        doc["enabled"] = bool(definition["automatedCollectionAllowed"] and definition["id"] in enabled_ids)
        doc["lastRunAt"] = None
        doc["lastStatus"] = "never_run"
        doc["lastError"] = None
        doc["jobsCollected"] = 0
        doc["updatedAt"] = date.today().isoformat()
        docs.append(doc)
    return docs


def get_source(source_id: str) -> dict | None:
    return next((dict(s) for s in SOURCE_DEFINITIONS if s["id"] == source_id), None)
