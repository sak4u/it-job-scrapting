"""Connectors for publisher-provided public job feeds.

Only the feeds explicitly published by the sites (llms-full.txt) and their
linked Markdown detail pages are read. No search pages, accounts, CVs or
application endpoints are touched.
"""
from __future__ import annotations

import logging
import re
from typing import Any

from ..config import settings
from ..models import ConnectorReport, RawJob
from ..sources import get_source
from .base import BaseConnector, CollectedJobs, ConnectorCompliance, is_it_title
from .markdown import get_meta, parse_markdown_detail

logger = logging.getLogger(__name__)

_TANIT_ID = re.compile(r"/offres-md/(\d+)\.md")
_TANIT_JOB_ID = re.compile(r"/job/(\d+)/")
_KEEJOB_ID = re.compile(r"/offres-emploi/(\d+)/")
_DATE_AT_END = re.compile(r"publi[ée]e le\s+(\d{4}-\d{2}-\d{2})\s*$", re.IGNORECASE)


def _compliance(source_id: str) -> ConnectorCompliance:
    source = get_source(source_id) or {}
    return ConnectorCompliance(
        source_id=source_id,
        name=source.get("name", source_id),
        status=source.get("complianceStatus", "unknown"),
        automated_collection_allowed=bool(source.get("automatedCollectionAllowed")),
        robots_url=source.get("robotsUrl"),
        terms_url=source.get("termsUrl"),
        feed_url=source.get("feedUrl"),
        last_reviewed=source.get("lastReviewed", ""),
        notes=source.get("notes", ""),
        requires_review=bool(source.get("requiresReview")),
    )


def parse_tanit_feed(text: str) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for line in text.splitlines():
        line = line.strip()
        if not line.startswith("- ") or " | " not in line:
            continue
        parts = [part.strip() for part in line[2:].split(" | ")]
        if len(parts) < 8:
            continue
        title = " | ".join(parts[:-7]).strip()
        company, city, contract, published, url, md_url, work_mode = parts[-7:]
        if "/job/" not in url or not md_url:
            continue
        match = _TANIT_ID.search(md_url) or _TANIT_JOB_ID.search(url)
        external_id = match.group(1) if match else None
        items.append(
            {
                "title": title,
                "company": company,
                "city": city,
                "contract": contract,
                "published": published,
                "url": url,
                "md_url": md_url,
                "work_mode": work_mode,
                "external_id": external_id,
            }
        )
    return items


def parse_keejob_feed(text: str) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    line_re = re.compile(r"^- \[(.*?)\]\((https://www\.keejob\.com/offres-emploi/[^)]+\.md)\):\s*(.*)$")
    for line in text.splitlines():
        match = line_re.match(line.strip())
        if not match:
            continue
        title, md_url, rest = match.groups()
        chunks = [chunk.strip() for chunk in rest.split(" · ") if chunk.strip()]
        published = None
        if chunks:
            date_match = _DATE_AT_END.search(chunks[-1])
            if date_match:
                published = date_match.group(1)
                chunks = chunks[:-1]
        work_mode = None
        if chunks and chunks[-1].lower() in {"sur site", "télétravail", "teletravail", "hybride", "remote"}:
            work_mode = chunks.pop()
        company = chunks[0] if chunks else "Unknown"
        location = chunks[1] if len(chunks) > 1 else ""
        contract = " · ".join(chunks[2:]) if len(chunks) > 2 else ""
        id_match = _KEEJOB_ID.search(md_url)
        items.append(
            {
                "title": title,
                "company": company,
                "city": location.split(",")[0].strip() if location else "",
                "location": location,
                "contract": contract,
                "published": published,
                "url": md_url.removesuffix(".md"),
                "md_url": md_url,
                "work_mode": work_mode,
                "external_id": id_match.group(1) if id_match else None,
            }
        )
    return items


class PublicFeedConnector(BaseConnector):
    feed_parser: Any = staticmethod(parse_tanit_feed)

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self.compliance = _compliance(self.source_id)

    def _build_job(self, item: dict[str, Any], detail: dict[str, Any] | None) -> RawJob:
        metadata = (detail or {}).get("metadata", {})
        description = (detail or {}).get("description", "")
        title = (detail or {}).get("title") or item["title"]
        company = get_meta(metadata, "entreprise", "company") or item["company"]
        location = get_meta(metadata, "lieu", "location") or item.get("location")
        city = item.get("city")
        if location:
            city = location.split(",")[0].strip()
        contract = get_meta(metadata, "type de contrat", "contrat", "contract") or item.get("contract")
        experience = get_meta(metadata, "expérience", "experience")
        published = get_meta(metadata, "date de publication", "date de publication") or item.get("published")
        expires = (detail or {}).get("expiresAt") or get_meta(metadata, "date d'expiration", "date dexpiration")
        work_mode = get_meta(metadata, "mode de travail") or item.get("work_mode")
        reference = get_meta(metadata, "référence", "reference keejob", "référence keejob")
        sector = get_meta(metadata, "secteur", "métiers", "metiers")
        return RawJob(
            source=self.source_id,
            externalId=item.get("external_id"),
            url=item.get("url"),
            title=title,
            company=company,
            city=city,
            governorate=location,
            description=description,
            contractType=contract,
            experience=experience,
            publishedAt=published,
            expiresAt=expires,
            workMode=work_mode,
            isSynthetic=False,
            sourceMetadata={
                "feedUrl": self.compliance.feed_url,
                "detailUrl": item.get("md_url"),
                "reference": reference,
                "sector": sector,
                "workMode": work_mode,
                "feedPublished": item.get("published"),
            },
        )

    def collect(self, limit: int | None = None) -> CollectedJobs:
        report = ConnectorReport(source=self.source_id)
        jobs: list[RawJob] = []
        if not self.compliance.feed_url:
            report.errors.append("No public feed configured")
            return CollectedJobs(jobs, report)
        requested = settings.max_details_per_run if limit is None else max(0, limit)
        max_details = min(requested, settings.max_details_per_run)
        try:
            feed_text = self.fetch_text(self.compliance.feed_url)
        except Exception as exc:  # network failures are reported, not hidden
            report.errors.append(f"Feed fetch failed: {exc}")
            return CollectedJobs(jobs, report)

        items = self.feed_parser(feed_text)
        report.metadata["feedItems"] = len(items)
        candidates = [item for item in items if is_it_title(item["title"])]
        report.metadata["itCandidates"] = len(candidates)
        report.skipped = len(items) - len(candidates)

        for item in candidates[:max_details]:
            detail = None
            try:
                detail_text = self.fetch_text(item["md_url"])
                detail = parse_markdown_detail(detail_text)
                report.details_fetched += 1
            except Exception as exc:
                report.errors.append(f"Detail fetch failed for {item.get('external_id')}: {exc}")
            try:
                jobs.append(self._build_job(item, detail))
            except Exception as exc:
                report.errors.append(f"Invalid feed row {item.get('external_id')}: {exc}")
        report.fetched = len(jobs)
        report.metadata["detailsLimit"] = max_details
        return CollectedJobs(jobs, report)


class TanitjobsConnector(PublicFeedConnector):
    source_id = "tanitjobs"
    name = "Tanitjobs"
    feed_parser = staticmethod(parse_tanit_feed)


class KeejobConnector(PublicFeedConnector):
    source_id = "keejob"
    name = "Keejob"
    feed_parser = staticmethod(parse_keejob_feed)


class AnetiConnector(BaseConnector):
    source_id = "aneti"
    name = "ANETI"

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self.compliance = _compliance(self.source_id)

    def collect(self, limit: int | None = None) -> CollectedJobs:
        report = ConnectorReport(source=self.source_id)
        report.errors.append(
            "ANETI automated collection is unavailable: no reachable public feed/API was found "
            "during the compliance review. Use an authorised CSV/JSON export instead."
        )
        return CollectedJobs([], report)
