import pytest

from app.taxonomy.locations import resolve_location
from app.taxonomy.occupations import UNCLASSIFIED, classify_occupation, get_occupation, seed_documents
from app.taxonomy.skills import extract_skills, normalize_skill_name, seed_documents as skill_documents


@pytest.mark.parametrize(
    ("title", "expected"),
    [
        ("Développeur(se) Full Stack React / Node.js", "fullstack-developer"),
        ("Développeur Fullstack Java Angular", "fullstack-developer"),
        ("Développeur Odoo", "backend-developer"),
        ("Ingénieur Backend Python", "backend-developer"),
        ("Développeur Front-End React", "frontend-developer"),
        ("Développeur web", "frontend-developer"),
        ("Stagiaire PFE Développement Web", "frontend-developer"),
        ("Data Analyst", "data-analyst"),
        ("Data Scientist Junior", "data-scientist"),
        ("Ingénieur DevOps", "devops-engineer"),
        ("Administrateur système et réseau", "system-administrator"),
        ("Technicien support informatique", "it-support"),
        ("Technicien Maintenance Informatique", "it-support"),
        ("Testeur QA automation", "qa-engineer"),
        ("Ingénieur QA", "qa-engineer"),
        ("Développeur Android / Kotlin", "mobile-developer"),
        ("Développeur iOS Swift", "mobile-developer"),
        ("Développeur PHP Symfony", "backend-developer"),
        ("Développeur React Native", "mobile-developer"),
        ("Chef de projet", UNCLASSIFIED),
        ("Chef de produit", "product-manager"),
        ("Consultant SAP FICO senior", "business-analyst"),
        ("ERP Functional Consultant", "business-analyst"),
        ("Chef de Projet ERP – M3", "it-project-manager"),
        ("Responsable IT", "it-project-manager"),
        ("Responsable du système d'information – RSI", "it-project-manager"),
        ("Infrastructure & Security Officer", "cybersecurity-engineer"),
        ("Service Desk analyst", "it-support"),
        ("Technicien de maintenance informatique et réseaux", "it-support"),
        ("Technicien maintenance photocopieurs & réseau", "it-support"),
        ("Planificateur réseau FTTH senior", "network-engineer"),
        ("Medical Biology Software Testers", "qa-engineer"),
        ("Junior AI Developer – LLM, NLP and Python", "ai-engineer"),
        ("Stage PFE – IA & Automatisation", "ai-engineer"),
        ("Stagiaire PFE – digital, data et intelligence artificielle", "ai-engineer"),
        ("Designer UI", "ui-ux-designer"),
        ("Responsable Gouvernance des Données", "data-analyst"),
        ("سائق شاحنة", UNCLASSIFIED),
    ],
)
def test_occupation_classification(title, expected):
    result = classify_occupation(title)
    assert result.occupation_id == expected


def test_ambiguous_or_out_of_domain_titles_are_flagged_not_forced():
    result = classify_occupation("Chef de projet")
    if result.occupation_id == UNCLASSIFIED:
        assert result.needs_review is True
    result = classify_occupation("Démarcheur qualité")
    assert result.occupation_id == UNCLASSIFIED
    assert result.needs_review is True


def test_qa_requires_it_context():
    it_qa = classify_occupation("Ingénieur QA", "Tests automatisés Selenium et Cypress pour une plateforme web")
    assert it_qa.occupation_id == "qa-engineer"
    assert it_qa.needs_review is False


def test_taxonomy_contains_required_occupations_and_aliases():
    slugs = {doc["slug"] for doc in seed_documents()}
    assert "software-engineer" in slugs
    assert len(seed_documents()) >= 21
    backend = get_occupation("backend-developer")
    assert backend is not None and any("odoo" in alias for alias in backend.aliases)
    assert "developpeur full stack" in get_occupation("fullstack-developer").aliases


@pytest.mark.parametrize(
    ("city", "location", "governorate", "is_remote"),
    [
        ("Tunis", "Tunis, Tunisie", "Tunis", False),
        ("Ariana", None, "Ariana", False),
        ("Ben Arous", None, "Ben Arous", False),
        ("Manouba", None, "La Manouba", False),
        ("Kef", None, "Le Kef", False),
        ("Sousse", None, "Sousse", False),
        ("Sfax", None, "Sfax", False),
        ("Gabès", None, "Gabès", False),
        ("Kebili", None, "Kébili", False),
        ("Médenine", None, "Médenine", False),
        (None, "Télétravail", "Remote", True),
        ("", "Remote", "Remote", True),
        (None, None, "Unknown", False),
    ],
)
def test_location_normalisation(city, location, governorate, is_remote):
    result = resolve_location(city, location)
    assert result.governorate == governorate
    assert result.is_remote is is_remote


def test_skill_extraction_handles_fr_en_ar_and_technical_tokens():
    matches = extract_skills(
        "Nous recherchons React.js, Node.js, C++, C# et .NET, PostgreSQL, Docker, Power BI.",
        "Communication efficace et travail d'équipe. Maîtrise de Kubernetes et de l'API REST.",
    )
    slugs = {match.slug for match in matches}
    assert {"react", "nodejs", "cpp", "csharp", "dotnet", "postgresql", "docker", "powerbi", "kubernetes", "rest-api", "communication"}.issubset(slugs)
    devops = extract_skills("Maîtrise de la conteneurisation, orchestration de conteneurs, supervision et infrastructure cloud.")
    assert {"docker", "kubernetes", "monitoring", "cloud-computing"}.issubset({match.slug for match in devops})
    support = extract_skills("Support utilisateur, assistance de proximité, câblage réseau, Active Directory et maintenance du matériel informatique.")
    assert {"helpdesk", "networking", "windows", "hardware"}.issubset({match.slug for match in support})
    design = extract_skills("Design System, wireframes, prototypage et maquettage.")
    assert {"design-system", "prototyping"}.issubset({match.slug for match in design})


def test_skill_extraction_does_not_match_inside_other_words():
    matches = extract_skills("Nous aimons le camping, la réactivité et les gestes techniques.")
    slugs = {match.slug for match in matches}
    assert "go" not in slugs
    assert "react" not in slugs
    assert "git" not in slugs


def test_skill_catalog_and_normalisation():
    documents = skill_documents()
    assert len(documents) >= 170
    assert normalize_skill_name("ReactJS").slug == "react"
    assert normalize_skill_name("Travail en équipe").slug == "teamwork"
    assert normalize_skill_name("compétence inventée xyz") is None
