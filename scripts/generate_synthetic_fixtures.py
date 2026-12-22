#!/usr/bin/env python3
"""Generate clearly-labelled SYNTHETIC job advertisements for demos and tests.

These records are invented. They are NOT real market data. They exist so the
pipeline and dashboard can be demonstrated without scraping restricted sources.
"""
from __future__ import annotations

import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(42)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "samples"
TODAY = date(2026, 12, 22)

COMPANIES = [
    ("Medina Tech", "Tunis"),
    ("Carthage Digital", "Tunis"),
    ("Tanit Software", "Ariana"),
    ("Sfax Cloud Systems", "Sfax"),
    ("Sahel Data Labs", "Sousse"),
    ("Byzantine Solutions", "Ben Arous"),
    ("Kairouan Web Studio", "Kairouan"),
    ("Bizerte Networks", "Bizerte"),
    ("Gabès Smart Industries", "Gabès"),
    ("Djerba Apps", "Médenine"),
    ("Nabeul Dev House", "Nabeul"),
    ("Monastir FinTech", "Monastir"),
    ("Zaghouan DevOps", "Zaghouan"),
    ("Sahara Data Labs", "Tozeur"),
    ("Manouba Security", "La Manouba"),
    ("Beja Digital", "Béja"),
    ("Sfax Robotics", "Sfax"),
    ("Tunis Product Guild", "Tunis"),
]

TEMPLATES = [
    {
        "titles": ["Développeur(se) Full Stack React / Node.js", "Full Stack Developer (React, NestJS)"],
        "occupation": "full stack", "city_options": ["Tunis", "Ariana", "Sousse", "Sfax", "La Soukra", "Centre Urbain Nord"],
        "description": "Vous développez des applications web avec React, TypeScript, Node.js et NestJS. Vous concevez des API REST, travaillez avec MongoDB et PostgreSQL, et déployez avec Docker, Git et Azure. Travail en équipe et communication sont essentielles.",
        "skills": "React, TypeScript, Node.js, NestJS, MongoDB, PostgreSQL, Docker, Azure, Git",
        "salary": (1400, 2400), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Développeur Frontend Angular", "Front-End Developer (Vue.js)", "Développeur(se) ReactJS"],
        "occupation": "frontend", "city_options": ["Tunis", "Ariana", "Nabeul", "Monastir", "La Marsa"],
        "description": "Intégration d'interfaces avec HTML5, CSS3, JavaScript et Angular. Maîtrise de TypeScript, Tailwind CSS, Redux et des tests avec Jest. Sens du détail et autonomie demandés.",
        "skills": "Angular, TypeScript, HTML, CSS, Tailwind CSS, Redux, Jest",
        "salary": (1100, 1900), "experience": "2 à 4 ans",
    },
    {
        "titles": ["Développeur Backend Java Spring Boot", "Backend Developer (Python / Django)", "Développeur PHP Laravel"],
        "occupation": "backend", "city_options": ["Tunis", "Ben Arous", "Sfax", "Sousse", "Béja"],
        "description": "Développement de services backend avec Java, Spring Boot, Hibernate et PostgreSQL. Exposition d'API REST, conteneurisation Docker, CI/CD avec Jenkins. Expérience Linux appréciée.",
        "skills": "Java, Spring Boot, Hibernate, PostgreSQL, REST API, Docker, Jenkins, Linux",
        "salary": (1300, 2200), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Développeur Mobile Flutter", "Mobile Developer (React Native)", "Développeur Android / Kotlin"],
        "occupation": "mobile", "city_options": ["Tunis", "Ariana", "Djerba", "Sousse"],
        "description": "Conception d'applications mobiles avec Flutter, Dart, Android et Kotlin. Publication sur les stores, Consommation d'API REST, tests automatisés et travail en méthode Scrum.",
        "skills": "Flutter, Dart, Android, Kotlin, React Native, REST API, Scrum",
        "salary": (1200, 2100), "experience": "2 à 5 ans",
    },
    {
        "titles": ["Data Analyst", "Analyste de données BI", "Business Intelligence Analyst"],
        "occupation": "data analyst", "city_options": ["Tunis", "Sfax", "Sousse", "Monastir"],
        "description": "Analyse de données avec SQL, Python, Pandas et Excel. Création de tableaux de bord Power BI et Tableau, modélisation de données et suivi des KPI métiers. Esprit d'analyse et rigueur.",
        "skills": "SQL, Python, Pandas, Excel, Power BI, Tableau, ETL, Data Modeling",
        "salary": (1000, 1800), "experience": "1 à 3 ans",
    },
    {
        "titles": ["Data Scientist", "Data Scientist (NLP)"],
        "occupation": "data scientist", "city_options": ["Tunis", "Ariana", "Sousse", "Sfax"],
        "description": "Développement de modèles de Machine Learning et Deep Learning avec Python, scikit-learn, TensorFlow et PyTorch. Traitement du langage naturel (NLP), Feature engineering et communication des résultats.",
        "skills": "Python, Machine Learning, Deep Learning, TensorFlow, PyTorch, NLP, scikit-learn, Pandas",
        "salary": (1800, 3200), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Ingénieur Machine Learning", "ML Engineer (MLOps)"],
        "occupation": "ml engineer", "city_options": ["Tunis", "Ariana", "Sfax"],
        "description": "Industrialisation de modèles Machine Learning avec Python, MLflow et Kubernetes. Mise en place de pipelines MLOps, API FastAPI, Docker et suivi avec Prometheus et Grafana.",
        "skills": "Python, Machine Learning, MLOps, Kubernetes, Docker, FastAPI, Prometheus, Grafana",
        "salary": (2000, 3500), "experience": "3 à 6 ans",
    },
    {
        "titles": ["Ingénieur IA / LLM", "AI Engineer (Generative AI)", "Ingénieur Intelligence Artificielle"],
        "occupation": "ai engineer", "city_options": ["Tunis", "Ariana", "Sousse"],
        "description": "Conception de solutions IA génératives avec Python, LLM, LangChain et Hugging Face. RAG, API REST, Docker, et évaluation des modèles. Anglais technique requis.",
        "skills": "Python, AI, LLM, LangChain, Hugging Face, Docker, REST API, NLP",
        "salary": (2200, 3800), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Ingénieur DevOps", "DevOps / SRE Engineer", "Ingénieur Cloud & DevOps"],
        "occupation": "devops", "city_options": ["Tunis", "Ariana", "Sousse", "Zaghouan"],
        "description": "Automatisation de l'infrastructure avec Docker, Kubernetes, Terraform et Ansible. Pipelines CI/CD (GitLab CI, Jenkins), supervision Prometheus et Grafana, Linux et scripting Bash.",
        "skills": "Docker, Kubernetes, Terraform, Ansible, GitLab CI, Jenkins, Prometheus, Grafana, Linux, Bash",
        "salary": (1800, 3200), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Ingénieur Cloud Azure", "Cloud Engineer (AWS)", "Architecte Cloud"],
        "occupation": "cloud", "city_options": ["Tunis", "Ariana", "Ben Arous"],
        "description": "Déploiement d'applications sur Azure et AWS. Kubernetes, Terraform, Docker, réseaux virtuels, sécurité cloud et optimisation des coûts. Certification Azure appréciée.",
        "skills": "Azure, AWS, Kubernetes, Terraform, Docker, Linux, CI/CD",
        "salary": (1900, 3300), "experience": "4 à 6 ans",
    },
    {
        "titles": ["Ingénieur Cybersécurité", "Security Engineer (SOC)", "Analyste SOC"],
        "occupation": "cybersecurity", "city_options": ["Tunis", "Ariana", "Sousse", "Manouba"],
        "description": "Surveillance et réponse aux incidents avec SIEM, Splunk et Wireshark. Tests d'intrusion (Pentest), OWASP, Burp Suite, Metasploit et Kali Linux. Connaissance ISO 27001.",
        "skills": "SIEM, Splunk, Wireshark, Pentest, OWASP, Burp Suite, Metasploit, Kali Linux, ISO 27001",
        "salary": (1700, 3000), "experience": "2 à 5 ans",
    },
    {
        "titles": ["Ingénieur QA / Test Automation", "Software Tester", "Testeur(se) Logiciel"],
        "occupation": "qa", "city_options": ["Tunis", "Sfax", "Sousse", "Bizerte"],
        "description": "Tests fonctionnels et automatisés d'applications web avec Selenium, Cypress, Playwright et Postman. Rédaction de plans de test, API REST, méthodologie Agile et Jira.",
        "skills": "Selenium, Cypress, Playwright, Postman, REST API, Agile, Jira, SQL",
        "salary": (1000, 1800), "experience": "2 à 4 ans",
    },
    {
        "titles": ["Administrateur Base de Données", "Database Administrator (Oracle DBA)"],
        "occupation": "dba", "city_options": ["Tunis", "Sfax", "Sousse", "Gabès"],
        "description": "Administration de bases Oracle, PostgreSQL et SQL Server. Sauvegardes, tuning SQL, PL/SQL, haute disponibilité sous Linux. Scripting Bash et supervision.",
        "skills": "Oracle, PostgreSQL, SQL Server, PL/SQL, SQL, Linux, Bash",
        "salary": (1500, 2600), "experience": "3 à 6 ans",
    },
    {
        "titles": ["Administrateur Système Linux", "System Administrator", "Ingénieur Systèmes"],
        "occupation": "sysadmin", "city_options": ["Tunis", "Ben Arous", "Sfax", "Bizerte"],
        "description": "Administration de serveurs Linux et Windows, virtualisation VMware, Docker, Nginx, Apache et scripting Bash. Supervision avec Grafana et gestion des sauvegardes.",
        "skills": "Linux, Windows, VMware, Docker, Nginx, Apache, Bash, Grafana",
        "salary": (1300, 2200), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Ingénieur Réseaux et Sécurité", "Network Engineer (Cisco)", "Administrateur Réseaux"],
        "occupation": "network", "city_options": ["Tunis", "Ariana", "Sousse", "Gabès"],
        "description": "Conception et exploitation de réseaux Cisco, commutation, routage, firewalls Fortinet, VPN et supervision. Certifications CCNA/CCNP appréciées. Langue anglaise.",
        "skills": "Cisco, CCNA, Firewall, Fortinet, Linux, Network",
        "salary": (1400, 2500), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Technicien Support Informatique", "IT Support / Helpdesk", "Technicien Helpdesk"],
        "occupation": "it support", "city_options": ["Tunis", "Ariana", "Sousse", "Sfax", "Kairouan"],
        "description": "Support utilisateurs niveau 1 et 2, gestion des tickets avec Jira, poste de travail Windows, Active Directory, réseau et dépannage matériel. Bonne communication et sens du service client.",
        "skills": "Windows, Jira, Network, Communication, Customer Orientation",
        "salary": (700, 1100), "experience": "1 à 2 ans",
    },
    {
        "titles": ["UI/UX Designer", "Product Designer (UI/UX)", "Designer UI/UX"],
        "occupation": "ui ux", "city_options": ["Tunis", "Ariana", "Sousse"],
        "description": "Conception d'interfaces et de parcours utilisateurs avec Figma, Adobe XD et prototypage. Design system, accessibilité, collaboration avec les développeurs React. Créativité et communication.",
        "skills": "Figma, Adobe XD, UI/UX, Communication, Creativity",
        "salary": (1200, 2000), "experience": "2 à 4 ans",
    },
    {
        "titles": ["Product Owner", "Product Manager", "Chef de produit digital"],
        "occupation": "product", "city_options": ["Tunis", "Ariana", "Sousse"],
        "description": "Définition de la roadmap produit, rédaction des user stories, priorisation du backlog avec Jira, animation des rituels Agile et Scrum. Communication et leadership.",
        "skills": "Agile, Scrum, Jira, Confluence, Communication, Leadership",
        "salary": (1800, 3000), "experience": "4 à 6 ans",
    },
    {
        "titles": ["Business Analyst", "Analyste Fonctionnel", "Business Analyst (IT)"],
        "occupation": "business analyst", "city_options": ["Tunis", "Ariana", "Sfax", "Monastir"],
        "description": "Recueil des besoins métier, rédaction des spécifications fonctionnelles, modélisation UML, tests fonctionnels et coordination avec les équipes techniques. Communication et esprit d'analyse.",
        "skills": "UML, SQL, Jira, Agile, Communication, Analytical Thinking",
        "salary": (1400, 2400), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Chef de projet IT", "IT Project Manager", "Chef de projet informatique"],
        "occupation": "it pm", "city_options": ["Tunis", "Ariana", "Sousse", "Sfax"],
        "description": "Pilotage de projets informatiques, planification, gestion des risques et coordination des équipes. Méthodologies Agile et Scrum, Jira, reporting et communication avec les parties prenantes.",
        "skills": "Agile, Scrum, Jira, Leadership, Communication, Time Management",
        "salary": (2000, 3400), "experience": "5 à 8 ans",
    },
    {
        "titles": ["Développeur Odoo", "Consultant Odoo / ERP"],
        "occupation": "backend", "city_options": ["Tunis", "Ariana", "Sfax"],
        "description": "Personnalisation de modules Odoo avec Python, PostgreSQL, XML et API REST. Analyse des besoins fonctionnels, tests et documentation. Expérience ERP confirmée.",
        "skills": "Python, Odoo, PostgreSQL, REST API, XML",
        "salary": (1300, 2300), "experience": "2 à 5 ans",
    },
    {
        "titles": ["Développeur(se) Full Stack Laravel / Vue.js", "Développeur Web PHP"],
        "occupation": "full stack", "city_options": ["Nabeul", "Sousse", "Tunis", "Kairouan"],
        "description": "Développement d'applications web avec PHP, Laravel, Vue.js, MySQL et Bootstrap. Intégration d'API REST, Git et déploiement Linux. Autonomie et rigueur.",
        "skills": "PHP, Laravel, Vue.js, MySQL, REST API, Git, Linux, Bootstrap",
        "salary": (1000, 1800), "experience": "2 à 4 ans",
    },
    {
        "titles": ["Ingénieur Data Engineer", "Data Engineer (Spark / Kafka)"],
        "occupation": "unclassified", "city_options": ["Tunis", "Ariana", "Sfax"],
        "description": "Construction de pipelines de données avec Python, Apache Spark, Kafka, Airflow et Snowflake. ETL, Data Warehouse, SQL et cloud AWS. Rigueur et autonomie.",
        "skills": "Python, Spark, Kafka, Airflow, Snowflake, ETL, SQL, AWS",
        "salary": (1800, 3200), "experience": "3 à 5 ans",
    },
    {
        "titles": ["Consultant SAP FICO", "Chef de projet ERP"],
        "occupation": "unclassified", "city_options": ["Tunis", "Sousse"],
        "description": "Accompagnement des clients sur les modules SAP FICO, analyse des processus financiers, paramétrage et formation des utilisateurs. Anglais courant.",
        "skills": "SAP, Excel, Communication, Analytical Thinking",
        "salary": (2000, 3500), "experience": "5 ans et plus",
    },
    {
        "titles": ["Stage PFE Développement Web", "Stagiaire Data Analyst"],
        "occupation": "intern", "city_options": ["Tunis", "Ariana", "Sousse", "Sfax", "Nabeul"],
        "description": "Stage de fin d'études : participation au développement d'une application web avec JavaScript, PHP, MySQL et Git. Découverte de Docker et des méthodes Agile.",
        "skills": "JavaScript, PHP, MySQL, Git, Docker, Agile",
        "salary": None, "experience": "Stage",
    },
    {
        "titles": ["Développeur(se) Full Stack confirmé(e)", "Ingénieur Logiciel Senior"],
        "occupation": "senior", "city_options": ["Tunis", "Ariana", "Ben Arous"],
        "description": "Développement d'applications critiques avec Java, Spring Boot, Angular, PostgreSQL et Docker. Architecture microservices, API REST, CI/CD et mentoring des juniors. 6 ans d'expérience minimum.",
        "skills": "Java, Spring Boot, Angular, PostgreSQL, Docker, Microservices, CI/CD, REST API",
        "salary": (2400, 4000), "experience": "5 ans et plus",
    },
    {
        "titles": ["Développeur(se) Full Stack React / Node.js", "Full Stack Developer (React, NestJS)"],
        "occupation": "full stack", "city_options": ["Tunis", "Ariana", "La Soukra"],
        "description": "Vous développez des applications web avec React, TypeScript, Node.js et NestJS. Vous concevez des API REST, travaillez avec MongoDB et PostgreSQL, et déployez avec Docker, Git et Azure. Travail en équipe et communication sont essentielles.",
        "skills": "React, TypeScript, Node.js, NestJS, MongoDB, PostgreSQL, Docker, Azure, Git",
        "salary": (1400, 2400), "experience": "3 à 5 ans",
    },
    {
        "titles": ["مطور ويب Full Stack (React / Node.js)", "مهندس بيانات Data Analyst"],
        "occupation": "arabic", "city_options": ["تونس", "أريانة", "سوسة"],
        "description": "تطوير تطبيقات ويب باستخدام React و Node.js و TypeScript وقواعد بيانات MongoDB. تحليل البيانات باستخدام Python و SQL و Power BI. العمل الجماعي والتواصل.",
        "skills": "React, Node.js, TypeScript, MongoDB, Python, SQL, Power BI, Teamwork, Communication",
        "salary": None, "experience": "2 إلى 5 سنوات",
    },
]

# Two deliberate exact duplicates (different URLs/external ids) and some edge cases.
DUPLICATES = [
    {
        "title": "Data Analyst",
        "company": "Sahel Data Labs",
        "city": "Sousse",
        "governorate": "Sousse",
        "description": "Analyse de données avec SQL, Python, Pandas et Excel. Création de tableaux de bord Power BI et Tableau, modélisation de données et suivi des KPI métiers. Esprit d'analyse et rigueur.",
        "contract_type": "CDI",
        "experience": "1 à 3 ans",
        "salary": "1100 - 1600 DT",
        "published_at": (TODAY - timedelta(days=5)).isoformat(),
        "url": "https://demo-fixture.local/jobs/synthetic-dup-data-analyst-2",
    },
    {
        "title": "Démarcheur qualité",
        "company": "Usine Synthétique SARL",
        "city": "Bizerte",
        "governorate": "Bizerte",
        "description": "Contrôle qualité en usine agroalimentaire, rédaction de procédures HACCP et audits internes. Poste non informatique servant à tester la revue manuelle.",
        "contract_type": "CDI",
        "experience": "1 à 2 ans",
        "salary": None,
        "published_at": (TODAY - timedelta(days=3)).isoformat(),
        "url": "https://demo-fixture.local/jobs/synthetic-unclassified-quality",
    },
]

EDGE_CASES = [
    {
        "title": "Technicien support informatique (poste sans date)",
        "company": "Medina Tech",
        "city": "Tunis",
        "governorate": "Tunis",
        "description": "Support informatique niveau 1, Windows, réseau et Jira. Communication et sens du service client.",
        "contract_type": "CDD",
        "experience": "Débutant",
        "salary": None,
        "published_at": None,
        "url": "https://demo-fixture.local/jobs/synthetic-no-date",
    },
    {
        "title": "Ingénieur DevOps (offre expirée)",
        "company": "Zaghouan DevOps",
        "city": "Zaghouan",
        "governorate": "Zaghouan",
        "description": "Kubernetes, Docker, Terraform, GitLab CI et Linux. Offre de démonstration expirée pour tester le statut.",
        "contract_type": "CDI",
        "experience": "3 à 5 ans",
        "salary": "1700 - 2600 DT",
        "published_at": (TODAY - timedelta(days=120)).isoformat(),
        "expires_at": (TODAY - timedelta(days=30)).isoformat(),
        "url": "https://demo-fixture.local/jobs/synthetic-expired",
    },
]


def main() -> None:
    rows: list[dict] = []
    idx = 0

    def add(title, company, city, governorate, template, job_idx, salary=None, published=None, experience=None, contract="CDI"):
        nonlocal idx
        idx += 1
        pub_date = published
        if pub_date is None:
            days_back = [1, 2, 3, 5, 8, 12, 18, 25, 33, 45, 60, 75, 90, 110, 140, 170][job_idx % 16]
            pub_date = (TODAY - timedelta(days=days_back)).isoformat()
        exp = experience or template["experience"]
        if salary is None and template["salary"] and job_idx % 3 != 0:
            low, high = template["salary"]
            jitter = job_idx % 5
            salary_text = f"{low + jitter * 50} - {high + jitter * 75} DT"
        else:
            salary_text = salary
        rows.append(
            {
                "source": "demo-fixture",
                "external_id": f"SYN-{idx:04d}",
                "url": f"https://demo-fixture.local/jobs/synthetic-{idx:04d}",
                "title": title,
                "company": company,
                "city": city,
                "governorate": governorate,
                "description": template["description"],
                "contract_type": contract if job_idx % 7 else "CDD",
                "experience": exp,
                "salary": salary_text,
                "published_at": pub_date,
                "expires_at": None,
                "skills": template["skills"],
                "work_mode": "Hybride" if job_idx % 9 == 0 else ("Télétravail" if job_idx % 11 == 0 else "Sur site"),
                "is_synthetic": True,
            }
        )

    counter = 0
    while len(rows) < 64:
        template = TEMPLATES[counter % len(TEMPLATES)]
        title = template["titles"][counter % len(template["titles"])]
        company, company_city = COMPANIES[(counter * 5 + 1) % len(COMPANIES)]
        city = template["city_options"][counter % len(template["city_options"])]
        add(title, company, city, "", template, counter)
        counter += 1

    for offset, dup in enumerate(DUPLICATES):
        idx += 1
        template = {
            "description": dup["description"],
            "skills": "SQL, Python, Pandas, Excel, Power BI, Tableau, ETL, Data Modeling" if "Data Analyst" in dup["title"] else "Communication, Rigor",
            "salary": None,
            "experience": dup["experience"],
        }
        rows.append(
            {
                "source": "demo-fixture",
                "external_id": f"SYN-{idx:04d}",
                "url": dup["url"],
                "title": dup["title"],
                "company": dup["company"],
                "city": dup["city"],
                "governorate": dup["governorate"],
                "description": dup["description"],
                "contract_type": dup["contract_type"],
                "experience": dup["experience"],
                "salary": dup["salary"],
                "published_at": dup["published_at"],
                "expires_at": None,
                "skills": template["skills"],
                "work_mode": "Sur site",
                "is_synthetic": True,
            }
        )

    for edge in EDGE_CASES:
        idx += 1
        rows.append(
            {
                "source": "demo-fixture",
                "external_id": f"SYN-{idx:04d}",
                "url": edge["url"],
                "title": edge["title"],
                "company": edge["company"],
                "city": edge["city"],
                "governorate": edge["governorate"],
                "description": edge["description"],
                "contract_type": edge["contract_type"],
                "experience": edge["experience"],
                "salary": edge["salary"],
                "published_at": edge["published_at"],
                "expires_at": edge.get("expires_at"),
                "skills": "",
                "work_mode": "Sur site",
                "is_synthetic": True,
            }
        )

    # Second guarantee duplicate: exact copy of the first generated advertisement.
    duplicate_copy = dict(rows[0])
    duplicate_copy["external_id"] = "SYN-DUP-0002"
    duplicate_copy["url"] = "https://demo-fixture.local/jobs/synthetic-dup-copy-0002"
    duplicate_copy["source_metadata"] = {"note": "Deliberate duplicate of SYN-0001 for pipeline tests"}
    rows.append(duplicate_copy)

    # One EUR-paid remote role to exercise multi-currency salary handling.
    rows.append(
        {
            "source": "demo-fixture",
            "external_id": "SYN-EUR-0001",
            "url": "https://demo-fixture.local/jobs/synthetic-eur-remote",
            "title": "Senior Backend Developer (Remote, EU)",
            "company": "Carthage Digital",
            "city": "Télétravail",
            "governorate": "",
            "description": "Remote backend role. Python, FastAPI, PostgreSQL, Redis, Docker and Kubernetes. Salary 3500 - 4500 EUR per month.",
            "contract_type": "CDI",
            "experience": "5 ans et plus",
            "salary": "3500 - 4500 EUR / mois",
            "published_at": (TODAY - timedelta(days=2)).isoformat(),
            "expires_at": None,
            "skills": "Python, FastAPI, PostgreSQL, Redis, Docker, Kubernetes",
            "work_mode": "Télétravail",
            "is_synthetic": True,
        }
    )

    OUT.mkdir(parents=True, exist_ok=True)
    payload = {
        "_meta": {
            "synthetic": True,
            "label": "SYNTHETIC DEMO DATA - not real job advertisements",
            "generatedAt": TODAY.isoformat(),
            "notice": (
                "All rows are invented for testing and demonstration. Company names are fictional. "
                "Do not present these figures as real Tunisian market statistics."
            ),
            "count": len(rows),
        },
        "jobs": rows,
    }
    (OUT / "synthetic_jobs.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    csv_fields = [
        "source", "external_id", "url", "title", "company", "city", "governorate", "description",
        "contract_type", "experience", "salary", "published_at", "expires_at", "skills", "work_mode", "is_synthetic",
    ]
    with (OUT / "synthetic_jobs.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=csv_fields)
        writer.writeheader()
        for row in rows:
            writer.writerow({key: ("" if row.get(key) is None else row.get(key)) for key in csv_fields})
    print(f"Wrote {len(rows)} synthetic jobs to {OUT}")


if __name__ == "__main__":
    main()
