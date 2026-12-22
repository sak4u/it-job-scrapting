from pathlib import Path

from app.connectors.base import is_it_title
from app.connectors.file_import import FileImportConnector
from app.connectors.feeds import parse_keejob_feed, parse_tanit_feed
from app.connectors.markdown import parse_markdown_detail

SAMPLE_MARKDOWN = """# Développeur Full Stack React / Node.js

- **Entreprise** : [Acme Tunisie](https://example.com/acme)
- **Localisation** : Tunis, Tunisie
- **Type de contrat** : CDI
- **Date de publication** : 2026-12-20
- **Date d'expiration** : 2027-01-20

## Description du poste

Nous recherchons un développeur React et Node.js.

## Exigences

- 3 ans d'expérience
- Docker et PostgreSQL

## Postuler

Contact recrutement.
"""


def test_markdown_parser_keeps_description_and_requirements_sections():
    parsed = parse_markdown_detail(SAMPLE_MARKDOWN)
    assert parsed["title"] == "Développeur Full Stack React / Node.js"
    assert parsed["metadata"]["entreprise"] == "Acme Tunisie"
    assert parsed["metadata"]["localisation"] == "Tunis, Tunisie"
    assert parsed["publishedAt"] == "2026-12-20"
    assert "Nous recherchons" in parsed["description"]
    assert "Docker et PostgreSQL" in parsed["description"]
    assert "Contact recrutement" not in parsed["description"]


def test_tanit_feed_parser():
    line = (
        "- Développeur Full Stack | Acme | Tunis | CDI | 2026-12-20 | "
        "https://www.tanitjobs.com/job/12345/developpeur-full-stack | "
        "https://www.tanitjobs.com/offres-md/12345.md | Hybride"
    )
    items = parse_tanit_feed(f"# Feed\n{line}\n")
    assert len(items) == 1
    assert items[0]["external_id"] == "12345"
    assert items[0]["title"] == "Développeur Full Stack"
    assert items[0]["company"] == "Acme"
    assert items[0]["city"] == "Tunis"
    assert items[0]["md_url"].endswith("/offres-md/12345.md")


def test_keejob_feed_parser():
    line = "- [Data Analyst](https://www.keejob.com/offres-emploi/98765/data-analyst.md): Analytiqa · Sfax, Tunisie · CDI · Télétravail · publiée le 2026-12-19"
    items = parse_keejob_feed(line)
    assert len(items) == 1
    assert items[0]["external_id"] == "98765"
    assert items[0]["company"] == "Analytiqa"
    assert items[0]["city"] == "Sfax"
    assert items[0]["published"] == "2026-12-19"
    assert items[0]["work_mode"] == "Télétravail"
    assert items[0]["url"] == "https://www.keejob.com/offres-emploi/98765/data-analyst"


def test_it_title_filter():
    assert is_it_title("Développeur Full Stack React")
    assert is_it_title("Ingénieur DevOps")
    assert is_it_title("Technicien support informatique")
    assert not is_it_title("Chef de chantier")
    assert not is_it_title("Agent commercial")
    assert not is_it_title("Contrôleur non destructif CND")
    assert not is_it_title("Ingénieur Électrique et Automatisation")
    assert not is_it_title("Télévendeurs – Énergie & Télécom")
    assert not is_it_title("Group Controller / BI Specialist")
    assert not is_it_title("Ingénieur Commercial")
    assert is_it_title("Business Intelligence Analyst")
    assert is_it_title("Technicien réseau et support informatique")
    assert is_it_title("Développeur Node.js")
    assert is_it_title("Stage PFE Développement Web")
    assert not is_it_title("RÉCEPTIONNAIRE ATELIER AUTOMOBILE")
    assert not is_it_title("Chargé de clientèle")
    assert is_it_title("Conseiller(ère)s clients helpdesk – support informatique à distance")
    assert is_it_title("Chef de Projet ERP (H/F) – M3, qualité des données et support utilisateurs")
    assert is_it_title("Medical Biology Software Testers (H/F) – healthcare software, manual testing")
    assert is_it_title("Responsable du système d'information – RSI (H/F) – infrastructures, sécurité et projets IT")
    assert is_it_title("Ingénieur IA – Opérations & Logistique")
    assert is_it_title("Expert Digital Twin & Blockchain freelance")
    assert is_it_title("مطور واجهات أمامية")
    assert not is_it_title("Responsable qualité (H/F) – système qualité ISO/IEC 17025")
    assert not is_it_title("Data and Quality Expert (H/F) – booking team, KPI, quality monitoring")
    assert not is_it_title("Chargé(e) de marketing digital et community manager")
    assert not is_it_title("Stage PFE marketing digital – réseaux sociaux")
    assert not is_it_title("Stagiaire PFE en Design Graphique (H/F) – Photoshop, Illustrator, InDesign, Figma, UI/UX")
    assert is_it_title("Planificateur réseau FTTH senior / Chef d'équipe (H/F) – QGIS, AutoCAD, HLD/LLD")
    assert is_it_title("Customer Support Engineer (H/F) – technicien(ne) support logiciel, CDI")
    assert is_it_title("Consultant SAP FICO senior (H/F) / Tunis")
    assert is_it_title("Responsable Gouvernance des Données")


def test_file_import_connector_marks_synthetic_rows(tmp_path: Path):
    csv_path = tmp_path / "jobs.csv"
    csv_path.write_text(
        "title,company,city,description,is_synthetic\n"
        "Développeur React,Acme,Tunis,React et Node.js,true\n"
        "Data Analyst,Betas,Sfax,SQL et Python,true\n",
        encoding="utf-8",
    )
    collected = FileImportConnector(path=csv_path, source="csv-import").collect()
    assert collected.report.fetched == 2
    assert all(job.is_synthetic for job in collected.jobs)
    assert collected.jobs[0].source == "csv-import"
    assert collected.jobs[0].external_id is None
