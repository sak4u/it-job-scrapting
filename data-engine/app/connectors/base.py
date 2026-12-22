"""Connector interface and compliant HTTP helpers."""
from __future__ import annotations

import logging
import re
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

import httpx

from ..config import settings
from ..models import ConnectorReport, RawJob

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ConnectorCompliance:
    source_id: str
    name: str
    status: str
    automated_collection_allowed: bool
    robots_url: str | None
    terms_url: str | None
    feed_url: str | None
    last_reviewed: str
    notes: str
    requires_review: bool = False

    def to_document(self) -> dict[str, Any]:
        return {
            "id": self.source_id,
            "name": self.name,
            "complianceStatus": self.status,
            "automatedCollectionAllowed": self.automated_collection_allowed,
            "robotsUrl": self.robots_url,
            "termsUrl": self.terms_url,
            "feedUrl": self.feed_url,
            "lastReviewed": self.last_reviewed,
            "notes": self.notes,
            "requiresReview": self.requires_review,
        }


@dataclass
class CollectedJobs:
    jobs: list[RawJob] = field(default_factory=list)
    report: ConnectorReport = field(default_factory=ConnectorReport)


class BaseConnector(ABC):
    source_id: str = "base"
    name: str = "Base"
    compliance: ConnectorCompliance

    def __init__(self, *, rate_limit_seconds: float | None = None, timeout: float | None = None) -> None:
        self.rate_limit_seconds = settings.rate_limit_seconds if rate_limit_seconds is None else rate_limit_seconds
        self.timeout = timeout or settings.http_timeout
        self._last_request = 0.0

    def _wait(self) -> None:
        elapsed = time.monotonic() - self._last_request
        if self.rate_limit_seconds > 0 and elapsed < self.rate_limit_seconds:
            time.sleep(self.rate_limit_seconds - elapsed)
        self._last_request = time.monotonic()

    def fetch_text(self, url: str) -> str:
        headers = {
            "User-Agent": settings.user_agent,
            "Accept": "text/plain,text/markdown,text/html;q=0.9,*/*;q=0.5",
            "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.6,ar;q=0.4",
        }
        last_error: Exception | None = None
        for attempt in range(1, 4):
            self._wait()
            try:
                with httpx.Client(timeout=self.timeout, follow_redirects=True, headers=headers) as client:
                    response = client.get(url)
                    if response.status_code == 429:
                        retry_after = float(response.headers.get("Retry-After", "5"))
                        logger.warning("Rate limited by %s, waiting %.1fs", url, retry_after)
                        time.sleep(min(retry_after, 30))
                        continue
                    response.raise_for_status()
                    return response.text
            except (httpx.HTTPError, httpx.TimeoutException) as exc:
                last_error = exc
                logger.warning("Fetch failed (%s/%s) %s: %s", attempt, 3, url, exc)
                time.sleep(1.5 * attempt)
        raise RuntimeError(f"Unable to fetch {url}: {last_error}")

    @abstractmethod
    def collect(self, limit: int | None = None) -> CollectedJobs:
        raise NotImplementedError


IT_NEGATIVE_PATTERNS = tuple(
    re.compile(pattern)
    for pattern in (
        r"\bbusiness[- ]?develop(er|ment|ment executive)\b",
        r"\bbizdev\b",
        r"\bcommercial(e)?\b",
        r"\bsales\b",
        r"\bapporteur d affaires\b",
        r"\bingenieur e d affaires\b",
        r"\bingenieur d affaires\b",
        r"\bcharge e d affaires\b",
        r"\bcharge d affaires\b",
        r"\bmarketing\b",
        r"\bgrowth\b",
        r"\bsocial media\b",
        r"\bcommunity manager\b",
        r"\bformateur\b",
        r"\bformateurs\b",
        r"\bformateur trice\b",
        r"\benseignant",
        r"\bprofesseur\b",
        r"\bcomptable\b",
        r"\bcomptabilite\b",
        r"\bauditeur\b",
        r"\bfiscal",
        r"\bpaie\b",
        r"\bressources humaines\b",
        r"\bcharge e de recrutement\b",
        r"\bcharge de recrutement\b",
        r"\brecrutement\b",
        r"\brecruitment\b",
        r"\bmagasinier\b",
        r"\bmagasin\b",
        r"\bgestionnaire de stock\b",
        r"\bgestion de stock\b",
        r"\binventaire\b",
        r"\bachats?\b",
        r"\bacheteur\b",
        r"\bapprovisionnement\b",
        r"\btransitaire\b",
        r"\bsupply chain\b",
        r"\bmarchandise\b",
        r"\bcaissier",
        r"\bguichetier",
        r"\bvendeur",
        r"\bteleconseiller",
        r"\btelevendeur\b",
        r"\bcharge e de clientele\b",
        r"\bagent d accueil\b",
        r"\breceptionnaire\b",
        r"\bsecretaire\b",
        r"\bassistant e administratif\b",
        r"\baide administratif\b",
        r"\bback office\b",
        r"\bimmobilier\b",
        r"\bmedical advisor\b",
        r"\bqa/qc\b",
        r"\bgenie civil\b",
        r"\belectromecanique\b",
        r"\belectrique\b",
        r"\belectrotechnique\b",
        r"\bmecanique\b",
        r"\bpetrol",
        r"\bautoclave",
        r"\bpolymerisation\b",
        r"\bchimie\b",
        r"\bagroalimentaire\b",
        r"\bagricole",
        r"\br d\b",
        r"\bgroupes electrogenes\b",
        r"\bcnd\b",
        r"\bcontrole non destructif\b",
        r"\bdesigner graphique\b",
        r"\bgraphiste\b",
        r"\bvideaste\b",
        r"\binfographiste\b",
        r"\bmonteur\b",
        r"\btelevente\b",
        r"\bcustomer care\b",
        r"\badmissions\b",
        r"\bpartenaire relais\b",
        r"\bchauffeur\b",
        r"\blivreur\b",
        r"\bgroup controller\b",
        r"\bhse\b",
        r"\bqhse\b",
        r"\batex\b",
        r"\biso 45001\b",
        r"\bincendie\b",
        r"\bclimatisation\b",
        r"\bfluides?\b",
        r"\bsanitaire",
        r"\bhydraulique\b",
        r"\bingenieur civil\b",
        r"\bingenieure civile?\b",
        r"\bbim\b",
        r"\bcreation de contenu\b",
        r"\bcontenu digital\b",
        r"\bdigital operations\b",
        r"\bcharge e digital\b",
        r"\bbeaute\b",
        r"\bbeauty\b",
        r"\bcosmetiques?\b",
        r"\bvente en ligne\b",
        r"\bdesign graphique\b",
        r"\bassurance qualite\b",
        r"\bsysteme qualite\b",
        r"\bsystemes qualite\b",
        r"\bmanagement de la qualite\b",
        r"\bnormes iso\b",
        r"\biso 9001\b",
        r"\biatf\b",
        r"\bresponsable securite\b(?!.*\b(informatique|it|si|systemes|reseaux|cyber)\b)",
    )
)

IT_POSITIVE_PATTERNS = tuple(
    re.compile(pattern)
    for pattern in (
        r"\b(developpeur|developpeuse|developer|dev)\b",
        r"\bdeveloppement (web|mobile|logiciel|informatique|applications?|full ?stack|front|back|logiciels?)\b",
        r"\b(software|logiciel|application|applications|web|mobile|full ?stack|front ?end|back ?end|cloud|devops|data|platform|ia|ai)\s+(engineer|engineering|developer|architect|lead)\b",
        r"\b(ingenieur|ingenieure|lead|leader technique|architecte|expert|consultant|consultante|specialiste|developpeur|developpeuse)\b[^|]{0,45}\b(logiciel|informatique|applications?|web|mobile|full ?stack|front ?end|back ?end|microservices|java|python|php|dotnet|net|react|angular|node|odoo|wordpress|salesforce|sap|erp|dynamics 365|bi|data|ia|ai|machine learning|llm|nlp|devops|cloud|cybersecurite|cyber security|securite|reseau|reseau|systeme|linux|qa|test logiciel)\b",
        r"\btech lead\b",
        r"\bcto\b",
        r"\barchitecte (logiciel|solution|solutions|technique|applicatif|cloud|data|systeme|reseau|securite)\b",
        r"\bfull ?stack\b",
        r"\bfront ?end\b",
        r"\bback ?end\b",
        r"\bwordpress\b",
        r"\bdata (analyst|scientist|engineer|architect|analytics|specialist|consultant|manager|steward|governance)\b",
        r"\b(analyste|consultant|consultante|developpeur|developpeuse|expert|specialiste|ingenieur|architecte|team leader)\b[^|]{0,35}\b(bi|business intelligence|power bi|tableau|data|machine learning|intelligence artificielle|ia|ai|llm|nlp)\b",
        r"\b(bi|power bi|business intelligence) (analyst|developer|developpeur|consultant|specialist|engineer|architecte)\b",
        r"\b(developpeur bi|analyste bi|consultant bi|team leader consultant power bi)\b",
        r"\b(ai|ia|ml|machine learning|deep learning|llm|nlp|genai)\s+(engineer|developer|scientist|specialist|research|architect)\b",
        r"\b(ingenieur|developpeur|developpeuse|consultant|specialiste|expert|architecte)\b[^|]{0,30}\b((ai|ia)( |$)|machine learning|deep learning|llm|nlp)\b",
        r"\b(intelligence artificielle|machine learning|llm|nlp|computer vision|mlops|blockchain|web3|smart contracts?|digital twin|iot|embedded|firmware)\b",
        r"\bqa (engineer|automation|automatisation|manual|test|logiciel)\b",
        r"\b(qa|test) (engineer|automatisation|automation|logiciel|software)\b",
        r"\b(ingenieur|ingenieure|stage|stagiaire|developpeur|analyste)\b[^|]{0,25}\bqa\b(?!\s*/)",
        r"\btesteur\b",
        r"\btest logiciel\b",
        r"\btest automation\b",
        r"\btests? automatis",
        r"\bautomatisation de tests?\b",
        r"\b(software|application|logiciel)\b[^|]{0,25}\btest(er|ers|ing|eur|euse)?\b",
        r"\btest(eur|euse|er|ers|ing)\b[^|]{0,30}\b(software|logiciel|application|qa)\b",
        r"\bdevops\b",
        r"\bsre\b",
        r"\bsite reliability\b",
        r"\b(administrateur|administratrice|sysadmin|ingenieur|technicien|technicienne|expert|consultant|planificateur|planificatrice)\b[^|]{0,40}\b(systemes?|systeme|reseau|reseaux|infrastructure|infogerance|linux|windows server|active directory|virtualisation|vmware|cloud)\b",
        r"\b(system administrator|network engineer|network administrator|sysadmin|it support|support informatique|helpdesk|help desk|service desk|technicien informatique|technicien maintenance informatique|technicien support|technicien superieur en informatique|technicien en informatique|technicien maintenance photocopieurs|technicien support it)\b",
        r"\b(technicien|technicienne)\b[^|]{0,25}\binformatique\b",
        r"\b(technicien|technicienne|support)\b[^|]{0,30}\b(logiciel|applications?|saas|software)\b",
        r"\b(technicien|technicienne)\b[^|]{0,30}\b(maintenance|support)\b[^|]{0,30}\b(informatique|reseau|it|helpdesk|parc)\b",
        r"\b(dba|database administrator|administrateur base de donnees|administrateur de bases de donnees)\b",
        r"\b(cybersecurite|cybersecurity|cyber security|securite informatique|securite des systemes|securite des si|infosec|devsecops)\b",
        r"\b(security|securite) (engineer|officer|analyst|consultant|architect|specialist|expert)\b",
        r"\b(ingenieur|consultant|analyste|expert|architecte|specialiste)\b[^|]{0,30}\b(securite|security|soc|pentest)\b",
        r"\b(lead|analyste|engineer|ingenieur|specialiste)?\s*soc\b(?!\w)",
        r"\bpentest",
        r"\bpenetration testing\b",
        r"\b(systeme d information|systemes d information|rsi|projets? it)\b",
        r"\b(responsable|directeur|directrice|manager|chef de service|architecte|consultant|analyste|ingenieur|expert)\b[^|]{0,45}\b(systeme d information|systemes d information|rsi)\b",
        r"\b(ui ?/? ?ux|ux|ui)( designer| design| engineer)?\b",
        r"\b(product designer|designer ui|designer ux|designer ui ux|graphic designer ui ux)\b",
        r"\b(product owner|product manager|technical product owner|product engineer)\b",
        r"\b(scrum master|agile coach|chef de projet (it|informatique|digital|technique|web|mobile|erp|logiciel|si|data|bi))\b",
        r"\bchef de projet (it|informatique|digital|technique|web|mobile|erp|logiciel|si|data|bi)\b",
        r"\b(technical project manager|it project manager|project manager it)\b",
        r"\b(responsable|directeur|directrice|manager|chef de service)\b[^|]{0,30}\b(informatique|it|si|systemes d information|digital|donnees|data|infrastructure)\b",
        r"\b(consultant|consultante|architecte|chef de projet|analyste|developpeur|developpeuse|specialiste|expert|engineer)\b[^|]{0,35}\b(sap|erp|odoo|dynamics 365|dynamics|salesforce|vistex)\b",
        r"\berp functional consultant\b",
        r"\bconsultant( e)? fonctionnel\b",
        r"\banalyste fonctionnel\b",
        r"\banalyste metier\b",
        r"\bbusiness analyst\b",
        r"\b(stage|stagiaire|pfe)\b[^|]{0,60}\b(developpement|informatique|web|mobile|data|ia|ai|intelligence artificielle|bi|cloud|cyber|securite|devops|qa|test|logiciel|full ?stack|front ?end|back ?end|systeme|reseau|digital)\b",
        r"\b(stage|stagiaire|pfe)\b[^|]{0,60}\b(developpeur|developer|ingenieur|designer ui ux|qa)\b",
        r"\b(informatique|it|digital)\b[^|]{0,20}\b(project|projet|support|technicien|ingenieur|consultant|responsable|charge|assistant|architecte|analyste|auditeur)\b",
    )
)

ARABIC_IT_TERMS = (
    "مطور",
    "مبرمج",
    "برمجيات",
    "برمجة",
    "معلوماتية",
    "بيانات",
    "شبكات",
    "امن سيبراني",
    "ذكاء اصطناعي",
    "فني معلوماتية",
    "دعم فني",
)


def is_it_title(title: str) -> bool:
    from ..utils import normalize_text

    normalized = normalize_text(title)
    if any(pattern.search(normalized) for pattern in IT_NEGATIVE_PATTERNS):
        return False
    if any(term in normalized for term in ARABIC_IT_TERMS):
        return True
    return any(pattern.search(normalized) for pattern in IT_POSITIVE_PATTERNS)
