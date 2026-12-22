"""Multilingual occupation normalisation (FR / EN / AR) with fuzzy matching.

The taxonomy is intentionally explicit and versioned. It is inspired by the
ESCO/ISCO structure but is *not* an official ESCO mapping; `escoCode` stays
null until a reviewed mapping is added. Low-confidence titles are flagged for
manual review instead of being silently forced into a category.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Iterable

from rapidfuzz import fuzz

from ..config import settings
from ..utils import normalize_text, slugify

UNCLASSIFIED = "unclassified"


@dataclass(frozen=True)
class Occupation:
    slug: str
    name: str
    category: str
    aliases: tuple[str, ...]
    priority_terms: tuple[str, ...] = ()
    require_any: tuple[str, ...] = ()
    esco_code: str | None = None

    def to_document(self) -> dict:
        return {
            "slug": self.slug,
            "name": self.name,
            "category": self.category,
            "aliases": list(self.aliases),
            "priorityTerms": list(self.priority_terms),
            "taxonomy": settings.taxonomy_version,
            "escoCode": self.esco_code,
            "isCustom": True,
        }


OCCUPATIONS: tuple[Occupation, ...] = (
    Occupation(
        "software-engineer",
        "Software Engineer",
        "Software Engineering",
        (
            "developpeur", "developpeuse", "developpeur informatique", "software engineer",
            "software developer", "ingenieur logiciel", "ingenieur developpement",
            "ingenieur en informatique", "ingenieur informatique", "analyste programmeur",
            "tech lead", "tech leader", "leader technique", "ingenieur genie logiciel",
            "genie logiciel", "blockchain", "developpeur blockchain", "digital twin",
            "smart contracts",
            "مطور برمجيات", "مهندس برمجيات", "مطور", "مبرمج",
        ),
        ("software", "logiciel", "informatique", "programmeur", "برمجيات"),
    ),
    Occupation(
        "frontend-developer",
        "Frontend Developer",
        "Software Engineering",
        (
            "developpeur frontend", "developpeur front end", "developpeur front-end",
            "frontend developer", "front end developer", "front-end developer",
            "developpeur web front", "developpeur web", "integrateur web", "web ui developer",
            "developpeur react", "developpeur angular", "developpeur vue",
            "developpement web", "developpeur web junior", "developpeur web et mobile",
            "مطور واجهات أمامية", "مطور واجهات", "مطور فرونت اند", "مهندس واجهات أمامية",
        ),
        ("frontend", "front end", "front-end", "ui developer", "react", "angular", "vue"),
    ),
    Occupation(
        "backend-developer",
        "Backend Developer",
        "Software Engineering",
        (
            "developpeur backend", "developpeur back end", "developpeur back-end",
            "backend developer", "back end developer", "back-end developer",
            "developpeur api", "developpeur serveur", "ingenieur backend",
            "developpeur java", "developpeur php", "developpeur python", "developpeur node",
            "developpeur odoo", "odoo developer", "consultant odoo", "developpeur erp",
            "مطور خلفي", "مطور خلفية", "مطور باك اند", "مهندس خوادم",
        ),
        ("backend", "back end", "back-end", "api developer", "server side"),
    ),
    Occupation(
        "fullstack-developer",
        "Full Stack Developer",
        "Software Engineering",
        (
            "developpeur full stack", "developpeur fullstack", "developpeur full-stack",
            "full stack developer", "fullstack developer", "full-stack developer",
            "full stack", "fullstack", "full-stack",
            "developpeur web full stack", "ingenieur full stack",
            "مطور متكامل", "مطور فل ستاك", "مطور ويب متكامل",
        ),
        ("full stack", "fullstack", "full-stack"),
    ),
    Occupation(
        "mobile-developer",
        "Mobile Developer",
        "Software Engineering",
        (
            "developpeur mobile", "developpeur ios", "developpeur android",
            "mobile developer", "ios developer", "android developer",
            "developpeur flutter", "developpeur react native", "developpement mobile",
            "مطور تطبيقات الجوال", "مطور موبايل", "مطور اندرويد", "مطور اي او اس",
        ),
        ("mobile", "ios", "android", "flutter", "react native", "swift", "kotlin"),
    ),
    Occupation(
        "data-analyst",
        "Data Analyst",
        "Data & AI",
        (
            "analyste de donnees", "analyste donnees", "data analyst",
            "analyste bi", "business intelligence analyst", "analyste business intelligence",
            "analyste decisionnel", "charge d etudes data", "developpeur bi", "bi developer",
            "power bi developer", "consultant bi", "data governance", "gouvernance des donnees",
            "محلل بيانات", "محلل ذكاء أعمال", "محلل معلوماتية",
        ),
        ("data analyst", "analyste de donnees", "business intelligence", "bi", "power bi", "tableau"),
    ),
    Occupation(
        "data-scientist",
        "Data Scientist",
        "Data & AI",
        (
            "data scientist", "scientifique des donnees", "scientist data",
            "ingenieur data science", "data science engineer",
            "عالم بيانات", "عالمة بيانات", "خبير علم البيانات",
        ),
        ("data scientist", "data science", "machine learning scientist"),
    ),
    Occupation(
        "machine-learning-engineer",
        "Machine Learning Engineer",
        "Data & AI",
        (
            "machine learning engineer", "ingenieur machine learning",
            "ingenieur ml", "ml engineer", "mlops engineer", "ingenieur mlops",
            "developpeur machine learning", "ingenieur intelligence artificielle",
            "مهندس تعلم الآلة", "مهندس تعلم الالة", "مطور تعلم الآلة",
        ),
        ("machine learning", "ml engineer", "mlops", "deep learning engineer"),
    ),
    Occupation(
        "ai-engineer",
        "AI Engineer",
        "Data & AI",
        (
            "ai engineer", "ingenieur ia", "ingenieur intelligence artificielle",
            "artificial intelligence engineer", "ingenieur ia generative",
            "developpeur ia", "llm engineer", "ingenieur llm",
            "intelligence artificielle", "ai developer", "ia developer", "ia",
            "ingenieur ai", "agentic ai",
            "مهندس ذكاء اصطناعي", "مهندس ذكاء إصطناعي", "مطور ذكاء اصطناعي",
        ),
        ("ai engineer", "artificial intelligence", "ingenieur ia", "llm", "generative ai"),
    ),
    Occupation(
        "devops-engineer",
        "DevOps Engineer",
        "Infrastructure & Cloud",
        (
            "devops engineer", "ingenieur devops", "devops", "site reliability engineer",
            "sre", "ingenieur sre", "ingenieur infrastructure", "cloud devops",
            "responsable infrastructure",
            "مهندس ديفوبس", "مهندس عمليات تطوير", "مهندس بنية تحتية",
        ),
        ("devops", "sre", "site reliability", "kubernetes", "terraform"),
    ),
    Occupation(
        "cloud-engineer",
        "Cloud Engineer",
        "Infrastructure & Cloud",
        (
            "cloud engineer", "ingenieur cloud", "cloud architect", "architecte cloud",
            "ingenieur cloud azure", "ingenieur cloud aws", "aws engineer", "azure engineer",
            "مهندس سحابة", "مهندس حوسبة سحابية", "مهندس كلاود",
        ),
        ("cloud engineer", "cloud architect", "aws", "azure", "gcp", "google cloud"),
    ),
    Occupation(
        "cybersecurity-engineer",
        "Cybersecurity Engineer",
        "Security",
        (
            "cybersecurity engineer", "ingenieur cybersecurite", "ingenieur securite informatique",
            "security engineer", "analyste securite", "analyste soc", "soc analyst",
            "pentester", "penetration tester", "ingenieur securite",
            "ingenieur reseaux et securite", "security officer",
            "مهندس أمن سيبراني", "مهندس أمن معلومات", "مختص أمن سيبراني", "محلل أمن سيبراني",
        ),
        ("cybersecurity", "cyber security", "securite informatique", "security engineer", "soc", "pentest"),
    ),
    Occupation(
        "qa-engineer",
        "Software Tester / QA",
        "Quality & Support",
        (
            "qa engineer", "quality assurance engineer", "testeur logiciel",
            "testeur qa", "ingenieur test", "ingenieur qa", "analyste qa",
            "software tester", "software testers", "qa analyst", "test automation engineer",
            "qa automation", "qa manual",
            "مهندس اختبار", "مهندس جودة برمجيات", "مختبر برمجيات", "مختبِر برمجيات",
        ),
        ("qa", "quality assurance", "testeur", "tester", "automation test", "selenium", "cypress"),
        require_any=("logiciel", "software", "application", "web", "mobile", "api", "qa", "automation", "selenium", "cypress", "java", "python", "test automation", "برمجيات", "اختبار"),
    ),
    Occupation(
        "database-administrator",
        "Database Administrator",
        "Infrastructure & Cloud",
        (
            "database administrator", "administrateur base de donnees", "administrateur bdd",
            "dba", "ingenieur base de donnees", "ingenieur bdd", "oracle dba",
            "مدير قواعد بيانات", "مدير قاعدة بيانات", "مهندس قواعد بيانات",
        ),
        ("database administrator", "dba", "base de donnees", "database engineer"),
    ),
    Occupation(
        "system-administrator",
        "System Administrator",
        "Infrastructure & Cloud",
        (
            "system administrator", "administrateur systeme", "administrateur systemes",
            "sysadmin", "ingenieur systeme", "ingenieur systemes", "administrateur serveur",
            "مدير أنظمة", "مدير نظام", "مسؤول أنظمة", "مهندس أنظمة",
        ),
        ("system administrator", "sysadmin", "administrateur systeme", "linux administrator"),
        require_any=("systeme", "system", "serveur", "server", "linux", "windows", "unix", "أنظمة", "نظام"),
    ),
    Occupation(
        "network-engineer",
        "Network Engineer",
        "Infrastructure & Cloud",
        (
            "network engineer", "ingenieur reseau", "ingenieur reseaux",
            "administrateur reseau", "administrateur reseaux", "network administrator",
            "planificateur reseau", "ingenieur telecom", "ingenieur telecommunication",
            "مهندس شبكات", "مهندس شبكة", "مدير شبكات", "مهندس اتصالات",
        ),
        ("network engineer", "reseau", "reseau", "telecom", "cisco", "ccna", "ccnp"),
        require_any=("reseau", "reseau", "network", "telecom", "cisco", "شبك"),
    ),
    Occupation(
        "it-support",
        "IT Support",
        "Quality & Support",
        (
            "technicien support informatique", "support informatique", "it support",
            "helpdesk", "help desk", "technicien helpdesk", "support technician",
            "technicien informatique", "technicien en informatique", "technicien maintenance informatique",
            "technicien en maintenance informatique", "technicien de maintenance informatique",
            "technicien maintenance",             "technicien support", "technicien support logiciel", "technicien superieur en informatique",
            "service desk", "service desk analyst", "agent de maintenance informatique",
            "agent support it", "support it",
            "دعم فني", "مسؤول دعم فني", "فني دعم", "فني معلوماتية", "دعم تقني",
        ),
        ("support informatique", "it support", "helpdesk", "help desk", "technicien informatique"),
        require_any=("support", "helpdesk", "help desk", "service desk", "informatique", "it", "technicien", "maintenance", "reseau", "logiciel", "دعم", "فني"),
    ),
    Occupation(
        "ui-ux-designer",
        "UI/UX Designer",
        "Design & Product",
        (
            "ui ux designer", "ui/ux designer", "ux designer", "ui designer",
            "designer ui ux", "designer ux", "designer ui", "product designer",
            "concepteur ui ux", "web designer",
            "مصمم واجهات المستخدم", "مصمم تجربة المستخدم", "مصمم واجهات", "مصمم UX", "مصمم UI",
        ),
        ("ui ux", "ui/ux", "ux designer", "ui designer", "product designer", "figma"),
        require_any=("ui", "ux", "designer", "design", "figma", "واجهات", "تصميم"),
    ),
    Occupation(
        "product-manager",
        "Product Manager",
        "Design & Product",
        (
            "product manager", "product owner", "chef de produit", "responsable produit",
            "product management", "cpo",
            "مدير منتج", "مسؤول منتج", "مالك المنتج",
        ),
        ("product manager", "product owner", "chef de produit", "produit"),
    ),
    Occupation(
        "business-analyst",
        "Business Analyst",
        "Business & Management",
        (
            "business analyst", "analyste metier", "analyste fonctionnel",
            "analyste d affaires", "analyste business", "consultant fonctionnel",
            "consultant sap", "consultant erp", "erp consultant", "erp functional consultant",
            "consultant microsoft dynamics", "consultant dynamics 365", "consultant fonctionnel erp",
            "business systems analyst", "analyste d applications",
            "محلل أعمال", "محلل نظم", "محلل وظيفي", "محلل أعمال تقنية",
        ),
        ("business analyst", "analyste fonctionnel", "analyste metier", "functional analyst"),
    ),
    Occupation(
        "it-project-manager",
        "IT Project Manager",
        "Business & Management",
        (
            "it project manager", "chef de projet it", "chef de projet informatique",
            "chef de projet digital", "chef de projet technique", "project manager it",
            "project manager informatique", "chef de projet si", "chef de projet logiciel",
            "scrum master", "agile coach", "chef de projet web", "chef de projet erp",
            "responsable it", "responsable informatique", "responsable du systeme d information",
            "responsable systeme d information", "responsable digital", "rsi",
            "مدير مشروع تقني", "مدير مشروع معلوماتي", "مدير مشاريع تقنية", "سكروم ماستر",
        ),
        ("chef de projet it", "chef de projet informatique", "it project manager", "scrum master"),
        require_any=("it", "informatique", "digital", "logiciel", "software", "technique", "web", "si", "data", "erp", "infrastructure", "systeme d information", "تقني", "معلوماتي"),
    ),
)

_BY_SLUG = {occ.slug: occ for occ in OCCUPATIONS}
_ALIAS_INDEX: list[tuple[Occupation, str, str]] = []
for _occ in OCCUPATIONS:
    for _alias in _occ.aliases:
        normalized_alias = normalize_text(_alias)
        if normalized_alias:
            _ALIAS_INDEX.append((_occ, _alias, normalized_alias))


@dataclass(frozen=True)
class Candidate:
    slug: str
    name: str
    score: float
    matched_alias: str


@dataclass(frozen=True)
class Classification:
    occupation_id: str
    occupation_name: str
    category: str
    confidence: float
    needs_review: bool
    matched_alias: str | None = None
    candidates: tuple[Candidate, ...] = field(default_factory=tuple)


def _contains_phrase(haystack: str, needle: str) -> bool:
    return f" {needle} " in f" {haystack} "


def _score_occupation(title: str, description: str, occ: Occupation) -> tuple[float, str | None]:
    title_tokens = set(title.split())
    best = 0.0
    best_alias: str | None = None
    for _occ, alias, normalized_alias in _ALIAS_INDEX:
        if _occ.slug != occ.slug:
            continue
        score = 0.0
        if _contains_phrase(title, normalized_alias):
            score = (100.0 if len(normalized_alias) > 4 else 96.0) + min(len(normalized_alias), 30) * 0.2
        else:
            score = float(fuzz.token_sort_ratio(title, normalized_alias))
        if score > best:
            best, best_alias = score, alias

    if best < 60 and description:
        desc = description[:1200]
        for _occ, alias, normalized_alias in _ALIAS_INDEX:
            if _occ.slug != occ.slug:
                continue
            if _contains_phrase(desc, normalized_alias):
                best = max(best, 72.0)
                best_alias = alias
                break

    if occ.priority_terms and any(_contains_phrase(title, normalize_text(term)) for term in occ.priority_terms):
        best = best + 6.0

    if occ.require_any:
        context = f"{title} {description[:800]}"
        if not any(normalize_text(term) in context for term in occ.require_any):
            best = min(best, 55.0)

    return best, best_alias


def classify_occupation(title: str, description: str | None = None) -> Classification:
    normalized_title = normalize_text(title)
    normalized_desc = normalize_text(description or "")
    if not normalized_title:
        return Classification(UNCLASSIFIED, "Unclassified / À revoir", "Unclassified", 0.0, True)

    scored: list[Candidate] = []
    for occ in OCCUPATIONS:
        score, alias = _score_occupation(normalized_title, normalized_desc, occ)
        if score > 0:
            scored.append(Candidate(occ.slug, occ.name, round(score, 2), alias or ""))

    scored.sort(key=lambda c: (-c.score, c.slug))
    if not scored:
        return Classification(UNCLASSIFIED, "Unclassified / À revoir", "Unclassified", 0.0, True)

    top = scored[0]
    runner_up = scored[1] if len(scored) > 1 else None
    margin = top.score - (runner_up.score if runner_up else 0)
    confidence = round(min(top.score, 99.5) / 100.0, 3)
    needs_review = top.score < settings.occupation_auto_threshold or (margin < 3 and top.score < 95)

    if top.score < settings.occupation_auto_threshold:
        return Classification(
            UNCLASSIFIED,
            "Unclassified / À revoir",
            "Unclassified",
            confidence,
            True,
            top.matched_alias or None,
            tuple(scored[:3]),
        )

    occ = _BY_SLUG[top.slug]
    return Classification(
        occ.slug,
        occ.name,
        occ.category,
        confidence,
        needs_review,
        top.matched_alias or None,
        tuple(scored[:3]),
    )


def occupation_slugs() -> Iterable[str]:
    return (occ.slug for occ in OCCUPATIONS)


def get_occupation(slug: str) -> Occupation | None:
    return _BY_SLUG.get(slug)


def seed_documents() -> list[dict]:
    return [occ.to_document() for occ in OCCUPATIONS]


def slug_for_title(title: str) -> str:
    return slugify(title)
