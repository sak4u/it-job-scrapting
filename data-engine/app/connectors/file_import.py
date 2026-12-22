"""CSV / JSON import connectors for authorised or synthetic data."""
from __future__ import annotations

import io
import json
from pathlib import Path
from typing import Any

import pandas as pd

from ..models import ConnectorReport, RawJob
from ..utils import normalize_text, utcnow
from .base import BaseConnector, CollectedJobs, ConnectorCompliance

_COLUMN_ALIASES: dict[str, tuple[str, ...]] = {
    "title": ("title", "original_title", "originaltitle", "intitule", "intitulé", "poste", "job_title", "jobtitle"),
    "company": ("company", "entreprise", "company_name", "companyname", "employeur"),
    "city": ("city", "ville", "location_city"),
    "governorate": ("governorate", "gouvernorat", "region", "state", "location"),
    "description": ("description", "desc", "job_description", "jobdescription", "details"),
    "contract_type": ("contract_type", "contracttype", "contract", "type_contrat", "typecontrat"),
    "experience": ("experience", "experience_level", "experiencelevel", "niveau_experience", "seniority"),
    "salary": ("salary", "salaire", "salary_range", "salaryrange", "remuneration"),
    "published_at": ("published_at", "publishedat", "date_publication", "publication_date", "date"),
    "expires_at": ("expires_at", "expiresat", "date_expiration", "expiration_date"),
    "url": ("url", "link", "lien", "job_url", "joburl"),
    "external_id": ("external_id", "externalid", "id", "reference", "job_id", "jobid"),
    "skills": ("skills", "competences", "required_skills", "requiredskills"),
    "work_mode": ("work_mode", "workmode", "mode_travail", "remote"),
    "is_synthetic": ("is_synthetic", "issynthetic", "synthetic", "demo", "is_demo"),
    "source": ("source", "source_id", "sourceid"),
}


def _row_value(row: dict[str, Any], field: str) -> Any:
    for alias in _COLUMN_ALIASES[field]:
        if alias in row and row[alias] not in (None, ""):
            value = row[alias]
            if isinstance(value, float) and pd.isna(value):
                continue
            return value
    return None


def _truthy(value: Any) -> bool:
    if value in (None, ""):
        return False
    if isinstance(value, bool):
        return value
    return normalize_text(str(value)) in {"true", "1", "yes", "oui", "demo", "synthetic", "sample"}


class FileImportConnector(BaseConnector):
    """Imports a local file or an uploaded payload. Not a network collector."""

    def __init__(
        self,
        *,
        path: str | Path | None = None,
        content: bytes | None = None,
        filename: str | None = None,
        source: str = "csv-import",
        is_synthetic: bool | None = None,
        **kwargs: Any,
    ) -> None:
        super().__init__(rate_limit_seconds=0, **kwargs)
        self.path = Path(path) if path else None
        self.content = content
        self.filename = filename or (self.path.name if self.path else "")
        self.source = source
        self.is_synthetic = is_synthetic
        self.compliance = ConnectorCompliance(
            source_id=source,
            name="File import",
            status="authorized_local_import",
            automated_collection_allowed=False,
            robots_url=None,
            terms_url=None,
            feed_url=None,
            last_reviewed=str(utcnow().date()),
            notes="Operator-provided import. The operator must ensure data usage rights.",
        )

    def _read_dataframe(self) -> tuple[pd.DataFrame, dict[str, Any]]:
        meta: dict[str, Any] = {}
        suffix = Path(self.filename).suffix.lower()
        if suffix == ".json":
            if self.content is not None:
                payload = json.loads(self.content.decode("utf-8"))
            else:
                payload = json.loads(Path(self.path).read_text(encoding="utf-8"))
            if isinstance(payload, dict):
                meta = payload.get("meta") or payload.get("_meta") or {}
                rows = payload.get("jobs") or payload.get("data") or payload.get("items") or []
                if isinstance(rows, dict):
                    rows = [rows]
                df = pd.DataFrame(rows)
            elif isinstance(payload, list):
                df = pd.DataFrame(payload)
            else:
                raise ValueError("JSON must be an array or an object with a jobs/data array")
        else:
            if self.content is not None:
                df = pd.read_csv(io.BytesIO(self.content), dtype=str, keep_default_na=False)
            else:
                df = pd.read_csv(self.path, dtype=str, keep_default_na=False)
        df.columns = [normalize_text(str(col)).replace(" ", "_") for col in df.columns]
        return df, meta

    def collect(self, limit: int | None = None) -> CollectedJobs:
        report = ConnectorReport(source=self.source)
        jobs: list[RawJob] = []
        try:
            df, meta = self._read_dataframe()
        except Exception as exc:
            report.errors.append(f"Import failed: {exc}")
            return CollectedJobs(jobs, report)

        report.metadata["rows"] = len(df)
        meta_synthetic = _truthy(meta.get("synthetic") or meta.get("isSynthetic") or meta.get("demo"))
        for index, raw_row in df.iterrows():
            if limit is not None and len(jobs) >= limit:
                break
            row = {str(k): v for k, v in raw_row.to_dict().items()}
            title = _row_value(row, "title")
            if not title:
                report.skipped += 1
                report.errors.append(f"Row {index + 2}: missing title")
                continue
            row_source = str(_row_value(row, "source") or self.source).strip()
            synthetic = (
                self.is_synthetic
                if self.is_synthetic is not None
                else meta_synthetic or _truthy(_row_value(row, "is_synthetic")) or "demo" in row_source or "synthetic" in row_source
            )
            try:
                jobs.append(
                    RawJob(
                        source=row_source,
                        externalId=_row_value(row, "external_id"),
                        url=_row_value(row, "url"),
                        title=str(title),
                        company=str(_row_value(row, "company") or "Unknown"),
                        city=_row_value(row, "city"),
                        governorate=_row_value(row, "governorate"),
                        description=str(_row_value(row, "description") or ""),
                        contractType=_row_value(row, "contract_type"),
                        experience=_row_value(row, "experience"),
                        salary=_row_value(row, "salary"),
                        publishedAt=_row_value(row, "published_at"),
                        expiresAt=_row_value(row, "expires_at"),
                        workMode=_row_value(row, "work_mode"),
                        skills=_row_value(row, "skills") or [],
                        isSynthetic=bool(synthetic),
                        sourceMetadata={"importedFrom": self.filename, "row": int(index) + 2},
                    )
                )
            except Exception as exc:
                report.skipped += 1
                report.errors.append(f"Row {index + 2}: {exc}")
        report.fetched = len(jobs)
        return CollectedJobs(jobs, report)


def import_file(path: str | Path, source: str = "csv-import", is_synthetic: bool | None = None) -> CollectedJobs:
    return FileImportConnector(path=path, source=source, is_synthetic=is_synthetic).collect()
