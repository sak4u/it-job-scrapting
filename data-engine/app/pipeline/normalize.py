"""Normalisation of titles, locations, contracts, experience and salaries."""
from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime

from ..models import RawJob
from ..taxonomy.locations import UNKNOWN, resolve_location
from ..taxonomy.occupations import Classification, classify_occupation
from ..taxonomy.skills import SkillMatch, extract_skills, normalize_skill_name
from ..utils import canonicalize_url, content_hash, normalize_text, parse_date, truncate, utcnow

_HF = re.compile(r"\((?:h\s*/\s*f|f\s*/\s*h)\)|\b(?:h\s*/\s*f|f\s*/\s*h)\b", re.IGNORECASE)
_GENDER = re.compile(r"\((?:se|e|trice|ère|ere|rice|ne|ve|eur|euse)\)", re.IGNORECASE)
_TITLE_NOISE = re.compile(r"\s{2,}")


@dataclass(frozen=True)
class ExperienceResult:
    level: str
    confidence: float


def clean_title(title: str) -> str:
    cleaned = _GENDER.sub("", title or "")
    cleaned = _HF.sub(" ", cleaned)
    cleaned = re.sub(r"\s*[-–—]\s*$", "", cleaned)
    return _TITLE_NOISE.sub(" ", cleaned).strip(" -–—")


def determine_experience(*texts: str | None) -> ExperienceResult:
    haystack = normalize_text(" ".join(t for t in texts if t))
    if not haystack:
        return ExperienceResult("unspecified", 0.0)

    if re.search(r"\b(stage|stagiaire|internship|intern|pfe|alternance|apprenti)\b", haystack):
        return ExperienceResult("internship", 0.9)
    if re.search(r"\b(junior|debutant|entry level|entry-level|moins de 2 ans|0 a 2 ans|0-2 ans|1 a 2 ans)\b", haystack):
        return ExperienceResult("junior", 0.85)
    if re.search(r"\b(lead|principal|head of|directeur|directrice|manager d equipe|team lead|tech lead)\b", haystack):
        return ExperienceResult("lead", 0.8)
    if re.search(r"\b(senior|experimente|expert|confirme|5 ans et plus|plus de 5 ans|8 ans|10 ans)\b", haystack):
        return ExperienceResult("senior", 0.8)
    if re.search(r"\b(3 a 5 ans|2 a 5 ans|3-5 ans|4 a 5 ans|2-4 ans|mid level|mid-level|intermediaire)\b", haystack):
        return ExperienceResult("mid", 0.85)
    if re.search(r"\b(3 ans|4 ans|5 ans|experience)\b", haystack):
        return ExperienceResult("mid", 0.55)
    if re.search(r"خبرة|سنوات|مبتدئ| junior", haystack):
        return ExperienceResult("mid", 0.45)
    return ExperienceResult("unspecified", 0.0)


_CONTRACT_PATTERNS: tuple[tuple[str, str], ...] = (
    ("cdi", r"\bcdi\b|contrat a duree indeterminee"),
    ("cdd", r"\bcdd\b|contrat a duree determinee"),
    ("sivp", r"\bsivp\b"),
    ("civp", r"\bcivp\b"),
    ("internship", r"\bstage\b|\bpfe\b|internship|alternance"),
    ("freelance", r"\bfreelance\b|independant|independent"),
    ("temporary", r"\binterim\b|\btemporary\b|\btemporaire\b"),
    ("part_time", r"\btemps partiel\b|\bpart time\b|\bpart-time\b"),
    ("full_time", r"\btemps plein\b|\bfull time\b|\bfull-time\b"),
)


def determine_contract(*texts: str | None) -> tuple[str, list[str]]:
    haystack = normalize_text(" ".join(t for t in texts if t))
    found: list[str] = []
    for key, pattern in _CONTRACT_PATTERNS:
        if re.search(pattern, haystack):
            found.append(key)
    if not found:
        return "unspecified", []
    priority = ["cdi", "cdd", "sivp", "civp", "internship", "freelance", "temporary", "part_time", "full_time"]
    primary = next((key for key in priority if key in found), found[0])
    return primary, found


def _parse_amount(raw: str) -> float | None:
    value = raw.strip().replace(" ", "").replace("\u00a0", "")
    if not value:
        return None
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", value):
        value = value.replace(".", "").replace(",", "")
    else:
        value = value.replace(",", ".")
        if value.count(".") > 1:
            parts = value.split(".")
            value = "".join(parts[:-1]) + "." + parts[-1]
    try:
        return float(value)
    except ValueError:
        return None


_CURRENCY = r"(TND|DT|DINARS?|DINAR|EUR|EUROS?|€|USD|DOLLARS?|\$)"
_NUMBER = r"(\d{1,3}(?:[ \u00a0.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)"


@dataclass(frozen=True)
class SalaryResult:
    min: float | None
    max: float | None
    currency: str | None
    period: str | None
    source_text: str | None


def _currency_code(raw: str) -> str:
    token = raw.upper()
    if token in {"€", "EUR", "EURO", "EUROS"}:
        return "EUR"
    if token in {"$", "USD", "DOLLAR", "DOLLARS"}:
        return "USD"
    return "TND"


def extract_salary(raw_salary: str | None, description: str | None = None) -> SalaryResult:
    candidates: list[str] = []
    if raw_salary:
        candidates.append(raw_salary)
    if description:
        # Only inspect nearby text around explicit currency mentions.
        for match in re.finditer(_CURRENCY, description, re.IGNORECASE):
            start = max(0, match.start() - 90)
            end = min(len(description), match.end() + 90)
            candidates.append(description[start:end])

    for text in candidates:
        normalized = text.replace("\u00a0", " ")
        period = "month"
        if re.search(r"par an|annuel|annuelle|per year|/an|yearly", normalized, re.IGNORECASE):
            period = "year"

        range_match = re.search(
            rf"{_NUMBER}\s*(?:-|–|—|a|à|et|to)\s*{_NUMBER}\s*{_CURRENCY}",
            normalized,
            re.IGNORECASE,
        )
        if range_match:
            low = _parse_amount(range_match.group(1))
            high = _parse_amount(range_match.group(2))
            if low and high:
                if low > high:
                    low, high = high, low
                if period == "year":
                    low, high = round(low / 12, 2), round(high / 12, 2)
                return SalaryResult(low, high, _currency_code(range_match.group(3)), "month", text.strip()[:200])

        single = re.search(rf"{_NUMBER}\s*{_CURRENCY}", normalized, re.IGNORECASE)
        if single:
            amount = _parse_amount(single.group(1))
            if amount:
                if period == "year":
                    amount = round(amount / 12, 2)
                return SalaryResult(amount, amount, _currency_code(single.group(2)), "month", text.strip()[:200])

        prefixed = re.search(rf"{_CURRENCY}\s*{_NUMBER}", normalized, re.IGNORECASE)
        if prefixed:
            amount = _parse_amount(prefixed.group(2))
            if amount:
                if period == "year":
                    amount = round(amount / 12, 2)
                return SalaryResult(amount, amount, _currency_code(prefixed.group(1)), "month", text.strip()[:200])

    return SalaryResult(None, None, None, None, None)


def resolve_external_id(raw: RawJob) -> str:
    if raw.external_id:
        return str(raw.external_id).strip()
    basis = raw.url or f"{raw.title}|{raw.company}|{raw.published_at}"
    return content_hash(raw.source, basis)[:32]


def normalize_raw_job(raw: RawJob) -> dict:
    title = clean_title(raw.title)
    normalized_title = normalize_text(title)
    classification: Classification = classify_occupation(title, raw.description)
    location = resolve_location(raw.city, raw.governorate or raw.city)
    experience = determine_experience(raw.experience, title, raw.description[:1500])
    contract_type, contract_types = determine_contract(raw.contract_type, raw.work_mode, title, raw.description[:800])
    salary = extract_salary(raw.salary, raw.description)

    matches: list[SkillMatch] = extract_skills(title, raw.description)
    provided: list[SkillMatch] = []
    for value in raw.provided_skills:
        normalized = normalize_skill_name(value)
        if normalized:
            provided.append(SkillMatch(normalized.slug, normalized.name, normalized.category, normalized.technical, 1, (value,)))
    merged: dict[str, SkillMatch] = {m.slug: m for m in matches}
    for item in provided:
        merged.setdefault(item.slug, item)
    skills = sorted(merged.values(), key=lambda m: m.slug)

    published = parse_date(raw.published_at)
    expires = parse_date(raw.expires_at)
    collected = utcnow()
    status = "active"
    if expires and expires < collected:
        status = "expired"

    canonical_url = canonicalize_url(raw.url)
    description = truncate(raw.description, 60_000)
    job_hash = content_hash(
        normalized_title,
        normalize_text(raw.company),
        normalize_text(location.governorate),
        normalize_text(description)[:12_000],
    )

    company_name = (raw.company or "Unknown").strip()
    company_key = normalize_text(company_name)
    confidential = company_key in {
        "entreprise confidentielle", "confidential", "entreprise anonyme", "anonyme", "unknown",
    }

    return {
        "source": raw.source,
        "externalId": resolve_external_id(raw),
        "url": raw.url,
        "canonicalUrl": canonical_url or None,
        "originalTitle": raw.title.strip(),
        "normalizedTitle": title,
        "titleKey": normalized_title,
        "occupationId": classification.occupation_id,
        "occupationLabel": classification.occupation_name,
        "occupationCategory": classification.category,
        "occupationConfidence": classification.confidence,
        "occupationCandidates": [
            {"slug": c.slug, "name": c.name, "score": c.score, "matchedAlias": c.matched_alias}
            for c in classification.candidates
        ],
        "needsReview": classification.needs_review,
        "companyName": company_name,
        "companyKey": company_key,
        "isConfidentialCompany": confidential,
        "governorate": location.governorate,
        "city": location.city or location.governorate,
        "locationConfidence": location.confidence,
        "isRemote": location.is_remote,
        "description": description,
        "skills": [m.slug for m in skills],
        "skillMatches": [m.to_document() for m in skills],
        "experienceLevel": experience.level,
        "experienceConfidence": experience.confidence,
        "contractType": contract_type,
        "contractTypes": contract_types,
        "salaryMin": salary.min,
        "salaryMax": salary.max,
        "currency": salary.currency,
        "salaryPeriod": salary.period,
        "salarySourceText": salary.source_text,
        "publishedAt": published,
        "expiresAt": expires,
        "collectedAt": collected,
        "status": status,
        "contentHash": job_hash,
        "duplicateOf": None,
        "duplicateReason": None,
        "isSynthetic": bool(raw.is_synthetic),
        "workMode": raw.work_mode,
        "sourceMetadata": raw.source_metadata,
        "taxonomyVersion": "JMIT-1.0",
    }


def serialize_dates(document: dict) -> dict:
    """MongoDB accepts datetimes; this helper is for API/JSON boundaries."""
    result = dict(document)
    for key in ("publishedAt", "expiresAt", "collectedAt"):
        value = result.get(key)
        if isinstance(value, datetime):
            result[key] = value.isoformat()
    return result
