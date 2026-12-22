"""Pydantic models used at the collection boundary."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class RawJob(BaseModel):
    """A job exactly as provided by a connector, before any enrichment."""

    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    source: str
    external_id: str | None = Field(default=None, alias="externalId")
    url: str | None = None
    title: str
    company: str = "Unknown"
    city: str | None = None
    governorate: str | None = None
    description: str = ""
    contract_type: str | None = Field(default=None, alias="contractType")
    experience: str | None = None
    salary: str | None = None
    published_at: str | datetime | None = Field(default=None, alias="publishedAt")
    expires_at: str | datetime | None = Field(default=None, alias="expiresAt")
    work_mode: str | None = Field(default=None, alias="workMode")
    provided_skills: list[str] = Field(default_factory=list, alias="skills")
    is_synthetic: bool = Field(default=False, alias="isSynthetic")
    source_metadata: dict[str, Any] = Field(default_factory=dict, alias="sourceMetadata")

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("title must not be blank")
        return value.strip()

    @field_validator("provided_skills", mode="before")
    @classmethod
    def coerce_skills(cls, value: Any) -> list[str]:
        if value in (None, ""):
            return []
        if isinstance(value, str):
            return [part.strip() for part in value.replace(";", ",").split(",") if part.strip()]
        if isinstance(value, (list, tuple, set)):
            return [str(item).strip() for item in value if str(item).strip()]
        return []


class ConnectorReport(BaseModel):
    source: str
    fetched: int = 0
    skipped: int = 0
    errors: list[str] = Field(default_factory=list)
    details_fetched: int = 0
    metadata: dict[str, Any] = Field(default_factory=dict)
