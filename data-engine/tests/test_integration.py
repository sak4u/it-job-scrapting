"""Integration tests run against an isolated database (jmit_test by default)."""
from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import analytics
from app import db as database
from app.api import app
from app.config import settings

SAMPLE_CSV = Path(__file__).resolve().parents[2] / "samples" / "synthetic_jobs.csv"
pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client():
    if not database.ping():
        pytest.skip("MongoDB is not reachable on the configured MONGO_URI")
    assert settings.mongo_db_name != "jmit", "Integration tests must never use the development database"
    db = database.get_db()
    db.client.drop_database(db.name)
    import_result = None
    with TestClient(app) as test_client:
        headers = {"X-API-Key": settings.api_key}
        seed = test_client.post("/seed", headers=headers)
        assert seed.status_code == 200
        with SAMPLE_CSV.open("rb") as handle:
            response = test_client.post(
                "/ingestion/import",
                headers=headers,
                data={"source": "demo-fixture", "is_synthetic": "true"},
                files={"file": ("synthetic_jobs.csv", handle, "text/csv")},
            )
        assert response.status_code == 200, response.text
        import_result = response.json()
        yield test_client, import_result
    database.get_db().client.drop_database(database.get_db().name)
    database.close()


def test_seed_creates_reference_catalog(client):
    _, import_result = client
    db = database.get_db()
    assert db[database.OCCUPATIONS].count_documents({}) >= 21
    assert db[database.SKILLS].count_documents({}) >= 170
    assert db[database.SOURCES].count_documents({}) == 6
    assert import_result["stats"]["fetched"] == 70
    assert import_result["stats"]["rejected"] == 0
    assert import_result["stats"]["duplicates"] >= 1
    assert import_result["snapshotCaptured"] is True


def test_import_is_idempotent_for_documents(client):
    test_client, first = client
    db = database.get_db()
    before = db[database.JOBS].count_documents({})
    headers = {"X-API-Key": settings.api_key}
    with SAMPLE_CSV.open("rb") as handle:
        response = test_client.post(
            "/ingestion/import",
            headers=headers,
            data={"source": "demo-fixture", "is_synthetic": "true"},
            files={"file": ("synthetic_jobs.csv", handle, "text/csv")},
        )
    assert response.status_code == 200
    assert response.json()["stats"]["inserted"] == 0
    assert db[database.JOBS].count_documents({}) == before
    assert first["stats"]["inserted"] == before - first["stats"]["duplicates"]


def test_confidential_companies_share_one_company_record(client):
    test_client, _ = client
    db = database.get_db()
    payload = (
        "source,external_id,url,title,company,city,governorate,description,contract_type,experience,is_synthetic\n"
        "demo-fixture,CONF-1,https://demo-fixture.local/jobs/conf-1,"
        "Développeur Full Stack,Entreprise confidentielle,Tunis,Tunis,"
        "Développement d'applications web React et Node.js.,CDI,3 à 5 ans,true\n"
        "demo-fixture,CONF-2,https://demo-fixture.local/jobs/conf-2,"
        "Technicien Support Helpdesk,Confidential,Sousse,Sousse,"
        "Support informatique et gestion des incidents.,CDI,1 à 3 ans,true\n"
    )
    response = test_client.post(
        "/ingestion/import",
        headers={"X-API-Key": settings.api_key},
        data={"source": "demo-fixture", "is_synthetic": "true"},
        files={"file": ("confidential.csv", payload.encode(), "text/csv")},
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["stats"]["rejected"] == 0
    assert result["stats"]["inserted"] == 2
    assert db[database.COMPANIES].count_documents({"key": "confidential"}) == 1
    assert db[database.COMPANIES].count_documents({"isConfidential": True}) == 1
    assert db[database.JOBS].count_documents({"companyKey": "confidential"}) == 2


def test_analytics_are_derived_from_imported_documents(client):
    client
    db = database.get_db()
    overview = analytics.overview(db)
    assert overview["totalCollected"] >= overview["totalAdvertisements"] > 0
    assert overview["activeAdvertisements"] > 0
    assert overview["recruitingCompanies"] > 0
    assert overview["salaryCoverage"] > 0
    assert overview["latestCollectedAt"] is not None
    assert overview["dataMode"] == "demo"
    assert overview["syntheticAdvertisements"] > 0
    assert overview["realAdvertisements"] == 0
    assert overview["activeAdvertisements"] + overview["expiredAdvertisements"] == overview["totalAdvertisements"]

    occupations = analytics.top_occupations(db, limit=5)
    assert occupations and occupations[0]["count"] > 0
    assert sum(item["count"] for item in occupations) <= overview["activeAdvertisements"]

    skills = analytics.top_skills(db, limit=10, technical_only=True)
    assert skills
    assert all(item.get("name") for item in skills)

    governorates = analytics.by_governorate(db)
    assert governorates and {item["governorate"] for item in governorates} >= {"Tunis"}

    levels = analytics.experience_levels(db)
    assert sum(item["count"] for item in levels) == overview["activeAdvertisements"]

    companies = analytics.top_companies(db, limit=5)
    assert companies and companies[0]["count"] > 0

    trends = analytics.trends(db, granularity="month", include_skills=True)
    assert trends["series"]
    active_dated = db[database.JOBS].count_documents({"status": "active", "publishedAt": {"$ne": None}})
    assert sum(point["jobs"] for point in trends["series"]) == active_dated > 0
    assert trends["skills"]
    top_technical = {item["name"] for item in skills}
    assert {series["name"] for series in trends["skills"]} <= top_technical
    for series in trends["skills"]:
        assert all(value["count"] > 0 for value in series["values"])

    salary = analytics.salary_stats(db)
    assert salary["advertisementsWithSalary"] == overview["salaryDataCount"] > 0
    by_currency = {item["currency"]: item for item in salary["currencies"]}
    assert {"TND", "EUR"} <= set(by_currency)
    tnd = by_currency["TND"]
    assert tnd["max"] >= tnd["median"] >= tnd["min"]
    assert tnd["reliable"] is True
    assert by_currency["EUR"]["reliable"] is False

    snapshots = analytics.recent_snapshots(db, limit=5)
    assert len(snapshots) >= 1


def test_public_and_protected_endpoints(client):
    test_client, _ = client
    assert test_client.get("/health").status_code == 200
    assert test_client.get("/sources").status_code == 200
    assert len(test_client.get("/sources").json()) == 6
    assert test_client.post("/seed").status_code == 401
    assert test_client.post("/ingestion/run", json={"source": "tanitjobs"}).status_code == 401
    logs = test_client.get("/ingestion/logs", headers={"X-API-Key": settings.api_key})
    assert logs.status_code == 200
    assert logs.json()[0]["source"] == "demo-fixture"
    assert "errors" in logs.json()[0]


def test_disabled_source_is_skipped_not_scraped(client):
    test_client, _ = client
    response = test_client.post(
        "/ingestion/run",
        headers={"X-API-Key": settings.api_key},
        json={"source": "aneti"},
    )
    assert response.status_code == 200
    result = response.json()["results"][0]
    assert result["status"] == "skipped"
