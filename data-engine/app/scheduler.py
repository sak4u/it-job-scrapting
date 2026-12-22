"""APScheduler-based daily collection worker (Docker service `scheduler`)."""
from __future__ import annotations

import logging
import time

from apscheduler.schedulers.blocking import BlockingScheduler
from apscheduler.triggers.cron import CronTrigger

from . import analytics
from . import db as database
from .config import settings
from .pipeline.ingest import run_enabled_sources, seed_sources_only

logging.basicConfig(level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("jmit.scheduler")


def scheduled_run() -> None:
    logger.info("Starting scheduled collection for %s", settings.live_sources)
    try:
        results = run_enabled_sources(triggered_by="scheduler")
        logger.info("Scheduled collection finished: %s", [r.get("status") for r in results])
        analytics.capture_snapshot(database.get_db(), source="scheduler")
    except Exception:
        logger.exception("Scheduled collection failed")


def main() -> None:
    if not settings.schedule_enabled:
        logger.info("SCHEDULE_ENABLED=false; scheduler exiting.")
        return
    database.ensure_indexes()
    seed_sources_only()
    scheduler = BlockingScheduler(timezone="UTC")
    scheduler.add_job(
        scheduled_run,
        CronTrigger(hour=settings.schedule_hour, minute=settings.schedule_minute),
        id="daily-collection",
        max_instances=1,
        coalesce=True,
    )
    logger.info(
        "Scheduler ready: daily at %02d:%02d UTC. Sources: %s",
        settings.schedule_hour,
        settings.schedule_minute,
        ", ".join(settings.live_sources),
    )
    try:
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        logger.info("Scheduler stopped")
        time.sleep(0)


if __name__ == "__main__":
    main()
