"""Runtime configuration for the JMIT data engine.

Values are read from environment variables and, for local development, from
the repository `.env` file. Nothing here is secret by default.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
for candidate in (ROOT / ".env", Path.cwd() / ".env"):
    if candidate.exists():
        load_dotenv(candidate, override=False)


def _bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, str(default)))
    except ValueError:
        return default


def _int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    mongo_uri: str = field(
        default_factory=lambda: os.getenv("MONGO_URI")
        or os.getenv("MONGODB_URI")
        or "mongodb://localhost:27017/jmit"
    )
    mongo_db_name: str = field(
        default_factory=lambda: os.getenv("MONGO_DB_NAME") or os.getenv("MONGODB_DB_NAME") or ""
    )
    redis_url: str = field(default_factory=lambda: os.getenv("REDIS_URL", "redis://localhost:6379/0"))
    api_key: str = field(default_factory=lambda: os.getenv("API_KEY", "change-me-engine-key"))
    log_level: str = field(default_factory=lambda: os.getenv("LOG_LEVEL", "INFO").upper())
    user_agent: str = field(
        default_factory=lambda: os.getenv(
            "HTTP_USER_AGENT",
            "JMIT-JobMarketIntelligence/1.0 (+https://localhost; research; contact: set-your-email)",
        )
    )
    http_timeout: float = field(default_factory=lambda: _float("HTTP_TIMEOUT_SECONDS", 25.0))
    rate_limit_seconds: float = field(default_factory=lambda: _float("COLLECTOR_RATE_LIMIT_SECONDS", 1.2))
    max_details_per_run: int = field(default_factory=lambda: _int("COLLECTOR_MAX_DETAILS_PER_RUN", 80))
    live_sources: tuple[str, ...] = field(
        default_factory=lambda: tuple(
            s.strip() for s in os.getenv("LIVE_SOURCES", "tanitjobs,keejob").split(",") if s.strip()
        )
    )
    schedule_enabled: bool = field(default_factory=lambda: _bool("SCHEDULE_ENABLED", False))
    schedule_hour: int = field(default_factory=lambda: _int("SCHEDULE_CRON_HOUR", 3))
    schedule_minute: int = field(default_factory=lambda: _int("SCHEDULE_CRON_MINUTE", 0))
    snapshot_after_ingest: bool = field(default_factory=lambda: _bool("SNAPSHOT_AFTER_INGEST", True))
    synthetic_data_enabled: bool = field(default_factory=lambda: _bool("SYNTHETIC_DATA_ENABLED", True))
    taxonomy_version: str = "JMIT-1.0"
    max_description_chars: int = 60_000
    dedupe_similarity_threshold: float = 95.0
    occupation_auto_threshold: float = 86.0
    occupation_review_threshold: float = 70.0


settings = Settings()
