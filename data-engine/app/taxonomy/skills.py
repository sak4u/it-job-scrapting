"""Normalised skill catalogue and multilingual extraction engine.

Extraction works on accent-insensitive, punctuation-normalised text with token
boundaries, which avoids common false positives such as Java in JavaScript or
React in React Native (the latter is intentionally reported as both React and
React Native). Aliases are mapped to one canonical skill entity.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from functools import lru_cache

from rapidfuzz import fuzz

from ..utils import normalize_text

SOFT_CATEGORY = "Soft Skills"


@dataclass(frozen=True)
class Skill:
    slug: str
    name: str
    category: str
    aliases: tuple[str, ...]
    technical: bool = True

    def to_document(self) -> dict:
        return {
            "slug": self.slug,
            "name": self.name,
            "category": self.category,
            "aliases": list(self.aliases),
            "technical": self.technical,
            "isCustom": False,
        }


def _skill(slug: str, name: str, category: str, aliases: tuple[str, ...], technical: bool = True) -> Skill:
    return Skill(slug, name, category, aliases, technical)


SKILLS: tuple[Skill, ...] = (
    # Programming languages
    _skill("python", "Python", "Programming Languages", ("Python", "Python3")),
    _skill("java", "Java", "Programming Languages", ("Java", "Java 8", "Java 11", "Java 17", "Java 21")),
    _skill("javascript", "JavaScript", "Programming Languages", ("JavaScript", "Javascript", "JS", "ECMAScript")),
    _skill("typescript", "TypeScript", "Programming Languages", ("TypeScript", "Typescript", "TS")),
    _skill("php", "PHP", "Programming Languages", ("PHP", "PHP 7", "PHP 8")),
    _skill("csharp", "C#", "Programming Languages", ("C#", "C Sharp", "CSharp")),
    _skill("cpp", "C++", "Programming Languages", ("C++", "CPP")),
    _skill("golang", "Go", "Programming Languages", ("Golang", "Go lang")),
    _skill("rust", "Rust", "Programming Languages", ("Rust",)),
    _skill("ruby", "Ruby", "Programming Languages", ("Ruby",)),
    _skill("kotlin", "Kotlin", "Programming Languages", ("Kotlin",)),
    _skill("swift", "Swift", "Programming Languages", ("Swift", "SwiftUI")),
    _skill("scala", "Scala", "Programming Languages", ("Scala",)),
    _skill("r-lang", "R", "Programming Languages", ("R language", "R programming", "langage R")),
    _skill("matlab", "MATLAB", "Programming Languages", ("MATLAB",)),
    _skill("sql", "SQL", "Programming Languages", ("SQL",)),
    _skill("plsql", "PL/SQL", "Programming Languages", ("PL/SQL", "PLSQL")),
    _skill("vba", "VBA", "Programming Languages", ("VBA", "Visual Basic")),
    _skill("dart", "Dart", "Programming Languages", ("Dart",)),
    _skill("elixir", "Elixir", "Programming Languages", ("Elixir",)),
    _skill("lua", "Lua", "Programming Languages", ("Lua",)),
    _skill("perl", "Perl", "Programming Languages", ("Perl",)),
    _skill("objective-c", "Objective-C", "Programming Languages", ("Objective-C", "Objective C")),
    _skill("bash", "Bash", "Programming Languages", ("Bash", "Shell scripting", "Shell")),
    # Frontend
    _skill("react", "React", "Frontend", ("React", "React.js", "ReactJS", "React JS")),
    _skill("angular", "Angular", "Frontend", ("Angular", "AngularJS", "Angular 2", "Angular 17")),
    _skill("vue", "Vue.js", "Frontend", ("Vue.js", "VueJS", "Vue JS", "Vue")),
    _skill("svelte", "Svelte", "Frontend", ("Svelte", "SvelteKit")),
    _skill("nextjs", "Next.js", "Frontend", ("Next.js", "NextJS", "Next JS")),
    _skill("nuxt", "Nuxt.js", "Frontend", ("Nuxt.js", "NuxtJS", "Nuxt")),
    _skill("html", "HTML", "Frontend", ("HTML", "HTML5")),
    _skill("css", "CSS", "Frontend", ("CSS", "CSS3")),
    _skill("sass", "Sass/SCSS", "Frontend", ("Sass", "SCSS", "Less")),
    _skill("tailwind", "Tailwind CSS", "Frontend", ("Tailwind CSS", "TailwindCSS", "Tailwind")),
    _skill("bootstrap", "Bootstrap", "Frontend", ("Bootstrap",)),
    _skill("jquery", "jQuery", "Frontend", ("jQuery", "JQuery")),
    _skill("redux", "Redux", "Frontend", ("Redux", "Redux Toolkit")),
    _skill("react-native", "React Native", "Frontend", ("React Native", "ReactNative")),
    _skill("flutter", "Flutter", "Frontend", ("Flutter",)),
    _skill("ionic", "Ionic", "Frontend", ("Ionic",)),
    _skill("android", "Android", "Frontend", ("Android", "Android SDK", "Jetpack Compose")),
    _skill("ios", "iOS", "Frontend", ("iOS", "iOS SDK", "SwiftUI")),
    # Backend
    _skill("nodejs", "Node.js", "Backend", ("Node.js", "NodeJS", "Node JS", "Node")),
    _skill("nestjs", "NestJS", "Backend", ("NestJS", "Nest.js", "Nest JS")),
    _skill("express", "Express.js", "Backend", ("Express.js", "ExpressJS", "Express JS")),
    _skill("spring-boot", "Spring Boot", "Backend", ("Spring Boot", "SpringBoot", "Spring")),
    _skill("django", "Django", "Backend", ("Django", "Django REST")),
    _skill("flask", "Flask", "Backend", ("Flask",)),
    _skill("fastapi", "FastAPI", "Backend", ("FastAPI", "Fast API")),
    _skill("laravel", "Laravel", "Backend", ("Laravel",)),
    _skill("symfony", "Symfony", "Backend", ("Symfony",)),
    _skill("dotnet", ".NET", "Backend", (".NET", "ASP.NET", "ASP.NET Core", "DotNet")),
    _skill("rails", "Ruby on Rails", "Backend", ("Ruby on Rails", "Rails")),
    _skill("graphql", "GraphQL", "Backend", ("GraphQL",)),
    _skill("rest-api", "REST API", "Backend", ("REST API", "API REST", "RESTful", "REST")),
    _skill("grpc", "gRPC", "Backend", ("gRPC",)),
    _skill("microservices", "Microservices", "Backend", ("Microservices", "Micro-services", "Architecture microservices")),
    _skill("odoo", "Odoo", "Backend", ("Odoo", "OpenERP")),
    _skill("hibernate", "Hibernate", "Backend", ("Hibernate", "JPA")),
    _skill("celery", "Celery", "Backend", ("Celery",)),
    # Databases
    _skill("mongodb", "MongoDB", "Databases", ("MongoDB", "Mongo DB", "Mongo")),
    _skill("postgresql", "PostgreSQL", "Databases", ("PostgreSQL", "Postgres", "Postgre SQL")),
    _skill("mysql", "MySQL", "Databases", ("MySQL", "My SQL")),
    _skill("oracle", "Oracle Database", "Databases", ("Oracle Database", "Oracle DB", "Oracle")),
    _skill("sql-server", "SQL Server", "Databases", ("SQL Server", "MSSQL", "Microsoft SQL Server")),
    _skill("sqlite", "SQLite", "Databases", ("SQLite",)),
    _skill("redis", "Redis", "Databases", ("Redis",)),
    _skill("elasticsearch", "Elasticsearch", "Databases", ("Elasticsearch", "Elastic Search", "OpenSearch")),
    _skill("cassandra", "Cassandra", "Databases", ("Cassandra",)),
    _skill("mariadb", "MariaDB", "Databases", ("MariaDB",)),
    _skill("dynamodb", "DynamoDB", "Databases", ("DynamoDB",)),
    _skill("firebase", "Firebase", "Databases", ("Firebase", "Firestore")),
    _skill("neo4j", "Neo4j", "Databases", ("Neo4j",)),
    # Cloud & DevOps
    _skill("aws", "AWS", "Cloud & DevOps", ("AWS", "Amazon Web Services")),
    _skill("azure", "Azure", "Cloud & DevOps", ("Azure", "Microsoft Azure")),
    _skill("gcp", "Google Cloud", "Cloud & DevOps", ("Google Cloud", "Google Cloud Platform", "GCP")),
    _skill("cloud-computing", "Cloud Computing", "Cloud & DevOps", ("Cloud Computing", "Cloud", "Cloud Infrastructure", "Infrastructure Cloud", "On-Premise")),
    _skill("docker", "Docker", "Cloud & DevOps", ("Docker", "Dockerfile", "Docker Compose", "Containers", "Containerisation", "Conteneurisation", "Conteneurs")),
    _skill("kubernetes", "Kubernetes", "Cloud & DevOps", ("Kubernetes", "K8s", "Orchestration de conteneurs", "Orchestration des conteneurs")),
    _skill("terraform", "Terraform", "Cloud & DevOps", ("Terraform",)),
    _skill("ansible", "Ansible", "Cloud & DevOps", ("Ansible",)),
    _skill("jenkins", "Jenkins", "Cloud & DevOps", ("Jenkins",)),
    _skill("gitlab-ci", "GitLab CI", "Cloud & DevOps", ("GitLab CI", "GitLab CI/CD")),
    _skill("github-actions", "GitHub Actions", "Cloud & DevOps", ("GitHub Actions",)),
    _skill("circleci", "CircleCI", "Cloud & DevOps", ("CircleCI",)),
    _skill("helm", "Helm", "Cloud & DevOps", ("Helm",)),
    _skill("argocd", "Argo CD", "Cloud & DevOps", ("Argo CD", "ArgoCD")),
    _skill("openshift", "OpenShift", "Cloud & DevOps", ("OpenShift",)),
    _skill("vmware", "VMware", "Cloud & DevOps", ("VMware", "vSphere")),
    _skill("linux", "Linux", "Cloud & DevOps", ("Linux", "Unix", "GNU/Linux", "Ubuntu", "Debian", "CentOS", "Red Hat")),
    _skill("nginx", "Nginx", "Cloud & DevOps", ("Nginx",)),
    _skill("apache", "Apache", "Cloud & DevOps", ("Apache", "Apache HTTP Server")),
    _skill("git", "Git", "Cloud & DevOps", ("Git", "GitHub", "GitLab", "Bitbucket")),
    _skill("prometheus", "Prometheus", "Cloud & DevOps", ("Prometheus",)),
    _skill("grafana", "Grafana", "Cloud & DevOps", ("Grafana",)),
    _skill("cicd", "CI/CD", "Cloud & DevOps", ("CI/CD", "CI CD", "Continuous Integration", "Integration continue", "Integration et deploiement continus")),
    _skill("monitoring", "Monitoring & Observability", "Cloud & DevOps", ("Monitoring", "Observability", "Supervision", "Supervision technique", "Supervision des services")),
    # Cybersecurity
    _skill("owasp", "OWASP", "Cybersecurity", ("OWASP",)),
    _skill("siem", "SIEM", "Cybersecurity", ("SIEM",)),
    _skill("splunk", "Splunk", "Cybersecurity", ("Splunk",)),
    _skill("wireshark", "Wireshark", "Cybersecurity", ("Wireshark",)),
    _skill("burp-suite", "Burp Suite", "Cybersecurity", ("Burp Suite", "BurpSuite")),
    _skill("metasploit", "Metasploit", "Cybersecurity", ("Metasploit",)),
    _skill("kali", "Kali Linux", "Cybersecurity", ("Kali Linux", "Kali")),
    _skill("nessus", "Nessus", "Cybersecurity", ("Nessus",)),
    _skill("iso27001", "ISO 27001", "Cybersecurity", ("ISO 27001", "ISO27001")),
    _skill("pentest", "Penetration Testing", "Cybersecurity", ("Penetration Testing", "Pentest", "Test d intrusion", "Tests d intrusion")),
    _skill("firewall", "Firewall", "Cybersecurity", ("Firewall", "Pare-feu", "Fortinet", "Palo Alto")),
    _skill("soc", "SOC", "Cybersecurity", ("SOC", "Security Operations Center")),
    _skill("gdpr", "GDPR", "Cybersecurity", ("GDPR", "RGPD")),
    # Data & BI
    _skill("pandas", "Pandas", "Data & BI", ("Pandas",)),
    _skill("numpy", "NumPy", "Data & BI", ("NumPy", "Numpy")),
    _skill("spark", "Apache Spark", "Data & BI", ("Apache Spark", "Spark", "PySpark")),
    _skill("hadoop", "Hadoop", "Data & BI", ("Hadoop",)),
    _skill("kafka", "Apache Kafka", "Data & BI", ("Apache Kafka", "Kafka")),
    _skill("airflow", "Apache Airflow", "Data & BI", ("Apache Airflow", "Airflow")),
    _skill("dbt", "dbt", "Data & BI", ("dbt", "Data Build Tool")),
    _skill("snowflake", "Snowflake", "Data & BI", ("Snowflake",)),
    _skill("bigquery", "BigQuery", "Data & BI", ("BigQuery",)),
    _skill("powerbi", "Power BI", "Data & BI", ("Power BI", "PowerBI")),
    _skill("tableau", "Tableau", "Data & BI", ("Tableau",)),
    _skill("looker", "Looker", "Data & BI", ("Looker",)),
    _skill("excel", "Excel", "Data & BI", ("Excel", "Microsoft Excel", "Advanced Excel")),
    _skill("etl", "ETL", "Data & BI", ("ETL", "ELT")),
    _skill("data-warehouse", "Data Warehouse", "Data & BI", ("Data Warehouse", "Datawarehouse", "Entrepot de donnees")),
    _skill("data-modeling", "Data Modeling", "Data & BI", ("Data Modeling", "Data Modelling", "Modelisation de donnees")),
    # AI & ML
    _skill("machine-learning", "Machine Learning", "AI & ML", ("Machine Learning", "Apprentissage automatique", "ML")),
    _skill("deep-learning", "Deep Learning", "AI & ML", ("Deep Learning", "Apprentissage profond")),
    _skill("nlp", "NLP", "AI & ML", ("NLP", "Natural Language Processing", "Traitement du langage naturel")),
    _skill("tensorflow", "TensorFlow", "AI & ML", ("TensorFlow",)),
    _skill("pytorch", "PyTorch", "AI & ML", ("PyTorch",)),
    _skill("sklearn", "scikit-learn", "AI & ML", ("scikit-learn", "Scikit Learn", "sklearn")),
    _skill("opencv", "OpenCV", "AI & ML", ("OpenCV",)),
    _skill("llm", "LLM", "AI & ML", ("LLM", "Large Language Models", "Large Language Model")),
    _skill("langchain", "LangChain", "AI & ML", ("LangChain", "Lang Chain")),
    _skill("huggingface", "Hugging Face", "AI & ML", ("Hugging Face", "HuggingFace")),
    _skill("computer-vision", "Computer Vision", "AI & ML", ("Computer Vision", "Vision par ordinateur")),
    _skill("mlops", "MLOps", "AI & ML", ("MLOps", "ML Ops")),
    # Systems & Networks
    _skill("networking", "Networking", "Systems & Networks", ("Networking", "Reseaux informatiques", "Reseau informatique", "Cablage reseau", "TCP/IP", "Routage", "Switching", "LAN", "WAN", "Cisco", "CCNA")),
    _skill("hardware", "Hardware & IT Maintenance", "Systems & Networks", ("Hardware", "Materiel informatique", "Maintenance informatique", "Maintenance preventive", "Maintenance curative", "Maintenance du materiel", "Equipements informatiques")),
    _skill("windows", "Windows & Microsoft 365", "Systems & Networks", ("Windows", "Windows Server", "Active Directory", "Microsoft 365", "Office 365", "Windows 10", "Windows 11")),
    _skill("helpdesk", "IT Support & Helpdesk", "Systems & Networks", ("Helpdesk", "Help Desk", "Service Desk", "Support informatique", "IT Support", "Support utilisateur", "Assistance utilisateur", "Assistance de proximite", "Support technique")),
    # Tools & methods
    _skill("agile", "Agile", "Tools & Methods", ("Agile", "Methode agile", "Agilite")),
    _skill("scrum", "Scrum", "Tools & Methods", ("Scrum",)),
    _skill("kanban", "Kanban", "Tools & Methods", ("Kanban",)),
    _skill("jira", "Jira", "Tools & Methods", ("Jira",)),
    _skill("confluence", "Confluence", "Tools & Methods", ("Confluence",)),
    _skill("uml", "UML", "Tools & Methods", ("UML",)),
    _skill("tdd", "TDD", "Tools & Methods", ("TDD", "Test Driven Development")),
    _skill("figma", "Figma", "Tools & Methods", ("Figma",)),
    _skill("design-system", "Design System", "Tools & Methods", ("Design System", "Design Systems", "Systeme de design", "Systeme de conception")),
    _skill("prototyping", "Prototyping & Wireframing", "Tools & Methods", ("Prototyping", "Prototypage", "Wireframe", "Wireframes", "Maquettage", "Maquette interactive")),
    _skill("adobe-xd", "Adobe XD", "Tools & Methods", ("Adobe XD",)),
    _skill("postman", "Postman", "Tools & Methods", ("Postman",)),
    _skill("selenium", "Selenium", "Tools & Methods", ("Selenium",)),
    _skill("cypress", "Cypress", "Tools & Methods", ("Cypress",)),
    _skill("playwright", "Playwright", "Tools & Methods", ("Playwright",)),
    _skill("jest", "Jest", "Tools & Methods", ("Jest",)),
    _skill("pytest", "Pytest", "Tools & Methods", ("Pytest", "PyTest")),
    _skill("sap", "SAP", "Tools & Methods", ("SAP", "SAP ERP", "SAP S/4HANA")),
    _skill("salesforce", "Salesforce", "Tools & Methods", ("Salesforce",)),
    _skill("power-platform", "Power Platform", "Tools & Methods", ("Power Platform", "Power Apps", "Power Automate")),
    # Soft skills
    _skill("communication", "Communication", SOFT_CATEGORY, ("Communication", "Communication skills", "Communication efficace", "التواصل"), False),
    _skill("teamwork", "Teamwork", SOFT_CATEGORY, ("Teamwork", "Team work", "Travail en equipe", "Esprit d equipe", "Team player", "العمل الجماعي"), False),
    _skill("problem-solving", "Problem Solving", SOFT_CATEGORY, ("Problem Solving", "Resolution de problemes", "Resolution de probleme", "Esprit d analyse", "حل المشكلات"), False),
    _skill("leadership", "Leadership", SOFT_CATEGORY, ("Leadership", "Management d equipe", "Encadrement", "القيادة"), False),
    _skill("adaptability", "Adaptability", SOFT_CATEGORY, ("Adaptability", "Adaptabilite", "Flexibilite", "Capacite d adaptation", "المرونة"), False),
    _skill("time-management", "Time Management", SOFT_CATEGORY, ("Time Management", "Gestion du temps", "Organisation", "إدارة الوقت"), False),
    _skill("critical-thinking", "Critical Thinking", SOFT_CATEGORY, ("Critical Thinking", "Pensee critique", "Esprit critique", "التفكير النقدي"), False),
    _skill("autonomy", "Autonomy", SOFT_CATEGORY, ("Autonomy", "Autonomie", "Self motivated", "الاستقلالية"), False),
    _skill("rigor", "Rigor", SOFT_CATEGORY, ("Rigor", "Rigueur", "Attention to detail", "Souci du detail", "الدقة"), False),
    _skill("creativity", "Creativity", SOFT_CATEGORY, ("Creativity", "Creativite", "Innovation", "الإبداع"), False),
    _skill("negotiation", "Negotiation", SOFT_CATEGORY, ("Negotiation", "Negociation", "التفاوض"), False),
    _skill("presentation", "Presentation", SOFT_CATEGORY, ("Presentation", "Presentation skills", "Prise de parole", "العرض"), False),
    _skill("customer-orientation", "Customer Orientation", SOFT_CATEGORY, ("Customer Orientation", "Orientation client", "Sens du service client", "خدمة العملاء"), False),
    _skill("analytical-thinking", "Analytical Thinking", SOFT_CATEGORY, ("Analytical Thinking", "Analytical skills", "Analyse", "التفكير التحليلي"), False),
    _skill("stress-management", "Stress Management", SOFT_CATEGORY, ("Stress Management", "Gestion du stress", "Resistance au stress", "إدارة الضغط"), False),
    _skill("mentoring", "Mentoring", SOFT_CATEGORY, ("Mentoring", "Coaching", "Tutorat", "الإرشاد"), False),
    _skill("conflict-resolution", "Conflict Resolution", SOFT_CATEGORY, ("Conflict Resolution", "Gestion des conflits", "حل النزاعات"), False),
)

_BY_SLUG = {skill.slug: skill for skill in SKILLS}
_ALIAS_TO_SKILL: dict[str, Skill] = {}
for _s in SKILLS:
    for _a in _s.aliases:
        _ALIAS_TO_SKILL[normalize_text(_a)] = _s

_BOUNDARY_CACHE: dict[str, re.Pattern[str]] = {}


def _pattern(alias: str) -> re.Pattern[str]:
    if alias not in _BOUNDARY_CACHE:
        _BOUNDARY_CACHE[alias] = re.compile(
            r"(?<![a-z0-9\u0600-\u06ff])" + re.escape(alias) + r"(?![a-z0-9\u0600-\u06ff])"
        )
    return _BOUNDARY_CACHE[alias]


@dataclass(frozen=True)
class SkillMatch:
    slug: str
    name: str
    category: str
    technical: bool
    occurrences: int
    matched_aliases: tuple[str, ...]

    def to_document(self) -> dict:
        return {
            "slug": self.slug,
            "name": self.name,
            "category": self.category,
            "technical": self.technical,
            "occurrences": self.occurrences,
            "matchedAliases": list(self.matched_aliases),
        }


def extract_skills(*texts: str | None) -> list[SkillMatch]:
    combined = "\n".join(t for t in texts if t)
    normalized = normalize_text(combined)
    if not normalized:
        return []
    haystack = f" {normalized} "
    found: dict[str, dict] = {}
    for skill in SKILLS:
        count = 0
        matched: list[str] = []
        seen_aliases: set[str] = set()
        for alias in skill.aliases:
            alias_norm = normalize_text(alias)
            if not alias_norm or alias_norm in seen_aliases:
                continue
            seen_aliases.add(alias_norm)
            occurrences = len(_pattern(alias_norm).findall(haystack))
            if occurrences:
                count += occurrences
                matched.append(alias)
        if count:
            found[skill.slug] = {"skill": skill, "count": count, "aliases": matched}
    result = [
        SkillMatch(
            item["skill"].slug,
            item["skill"].name,
            item["skill"].category,
            item["skill"].technical,
            item["count"],
            tuple(item["aliases"]),
        )
        for item in found.values()
    ]
    result.sort(key=lambda m: (m.category, -m.occurrences, m.name))
    return result


def normalize_skill_name(value: str | None) -> Skill | None:
    normalized = normalize_text(value)
    if not normalized:
        return None
    if normalized in _ALIAS_TO_SKILL:
        return _ALIAS_TO_SKILL[normalized]
    best: tuple[float, Skill | None] = (0.0, None)
    for alias, skill in _ALIAS_TO_SKILL.items():
        score = float(fuzz.token_set_ratio(normalized, alias))
        if score > best[0]:
            best = (score, skill)
    return best[1] if best[0] >= 90 else None


def seed_documents() -> list[dict]:
    return [skill.to_document() for skill in SKILLS]


def get_skill(slug: str) -> Skill | None:
    return _BY_SLUG.get(slug)


def technical_slugs() -> set[str]:
    return {s.slug for s in SKILLS if s.technical}


@lru_cache(maxsize=1)
def category_map() -> dict[str, str]:
    return {s.slug: s.category for s in SKILLS}
