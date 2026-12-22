from datetime import datetime, timedelta, timezone

from app.models import RawJob
from app.pipeline.normalize import clean_title, determine_contract, determine_experience, extract_salary, normalize_raw_job


def test_clean_title_removes_gender_suffixes_and_hf():
    assert clean_title("Développeur(se) Full Stack H/F") == "Développeur Full Stack"
    assert clean_title("Ingénieur(e) DevOps - (F/H)") == "Ingénieur DevOps"


def test_experience_levels():
    assert determine_experience("Stage PFE développeur").level == "internship"
    assert determine_experience("Développeur junior").level == "junior"
    assert determine_experience("3 à 5 ans d'expérience").level == "mid"
    assert determine_experience("Senior Backend Engineer").level == "senior"
    assert determine_experience("Tech Lead").level == "lead"


def test_contract_detection_prefers_cdi_and_returns_all_matches():
    primary, all_types = determine_contract("CDI", "Poste en CDI, possibilité de télétravail partiel")
    assert primary == "cdi"
    assert "cdi" in all_types
    assert determine_contract("Stage PFE")[0] == "internship"


def test_salary_extraction_tnd_range_and_annual_conversion():
    tnd = extract_salary("1 200 - 1 800 TND")
    assert (tnd.min, tnd.max, tnd.currency, tnd.period) == (1200, 1800, "TND", "month")
    eur = extract_salary("Salaire 3500 - 4500 EUR par mois")
    assert (eur.min, eur.max, eur.currency) == (3500, 4500, "EUR")
    annual = extract_salary("36 000 - 48 000 TND par an")
    assert (annual.min, annual.max, annual.period) == (3000, 4000, "month")
    single = extract_salary(None, "Rémunération : 2500 DT")
    assert (single.min, single.max, single.currency) == (2500, 2500, "TND")
    assert extract_salary("Selon profil").min is None


def test_normalize_raw_job_builds_full_document_and_marks_expired():
    raw = RawJob(
        source="demo-fixture",
        external_id="T-1",
        url="https://demo.local/job/1",
        title="Développeur(se) Full Stack React / Node.js H/F",
        company="Acme Tunisie",
        city="Tunis",
        description="CDI, 2 à 5 ans d'expérience. React, TypeScript, Node.js, Docker, PostgreSQL. Salaire 1500 - 2200 TND.",
        salary="1500 - 2200 TND",
        published_at="2026-12-01",
        is_synthetic=True,
    )
    document = normalize_raw_job(raw)
    assert document["originalTitle"].startswith("Développeur(se)")
    assert document["normalizedTitle"] == "Développeur Full Stack React / Node.js"
    assert document["occupationId"] == "fullstack-developer"
    assert document["needsReview"] is False
    assert document["governorate"] == "Tunis"
    assert document["experienceLevel"] == "mid"
    assert document["contractType"] == "cdi"
    assert document["salaryMin"] == 1500 and document["salaryMax"] == 2200
    assert {"react", "typescript", "nodejs", "docker", "postgresql"}.issubset(set(document["skills"]))
    assert document["status"] == "active"
    assert document["isSynthetic"] is True
    assert document["canonicalUrl"] == "https://demo.local/job/1"

    expired_raw = raw.model_copy(update={"external_id": "T-2", "expires_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()})
    assert normalize_raw_job(expired_raw)["status"] == "expired"
