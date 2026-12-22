"""Optional Celery integration (docker compose --profile celery)."""
from __future__ import annotations

from celery import Celery
from celery.schedules import crontab

from .config import settings

celery = Celery(
    "jmit",
    broker=settings.redis_url,
    backend=settings.redis_url,
)
celery.conf.timezone = "UTC"


@celery.task(name="jmit.run_collection")
def run_collection() -> list[dict]:
    from .pipeline.ingest import run_enabled_sources

    return run_enabled_sources(triggered_by="celery")


@celery.task(name="jmit.snapshot")
def snapshot() -> dict:
    from . import analytics
    from . import db as database

    return analytics.capture_snapshot(database.get_db(), source="celery")


celery.conf.beat_schedule = {
    "daily-collection": {
        "task": "jmit.run_collection",
        "schedule": crontab(hour=settings.schedule_hour, minute=settings.schedule_minute),
    },
    "daily-snapshot": {
        "task": "jmit.snapshot",
        "schedule": crontab(hour=(settings.schedule_hour + 1) % 24, minute=0),
    },
}
