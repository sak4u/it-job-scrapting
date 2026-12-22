"""Command-line interface for operators and tests."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import analytics
from . import db as database
from .config import settings
from .connectors.registry import connector_catalog
from .pipeline.ingest import import_jobs, run_enabled_sources, run_source
from .seed import seed_reference_data
from .sources import SOURCE_DEFINITIONS


def _print(payload) -> None:
    print(json.dumps(payload, indent=2, default=str))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli", description="JMIT data engine CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("seed", help="Create indexes and seed occupations, skills and sources")
    sub.add_parser("sources", help="List source compliance status")
    sub.add_parser("stats", help="Print the market overview")
    sub.add_parser("snapshot", help="Capture a market snapshot")

    import_cmd = sub.add_parser("import", help="Import a CSV or JSON file")
    import_cmd.add_argument("path")
    import_cmd.add_argument("--source", default="csv-import")
    group = import_cmd.add_mutually_exclusive_group()
    group.add_argument("--synthetic", action="store_true", help="Mark every imported row as synthetic")
    group.add_argument("--real", action="store_true", help="Force rows to be treated as real")

    run_cmd = sub.add_parser("run-source", help="Run one live source")
    run_cmd.add_argument("source")
    run_cmd.add_argument("--limit", type=int, default=None)

    run_all = sub.add_parser("run-all", help="Run all enabled live sources")
    run_all.add_argument("--limit", type=int, default=None)

    reset = sub.add_parser("reset", help="Drop all JMIT collections (destructive)")
    reset.add_argument("--yes", action="store_true", required=True)

    args = parser.parse_args(argv)
    if args.command == "seed":
        _print(seed_reference_data())
    elif args.command == "sources":
        _print(SOURCE_DEFINITIONS)
    elif args.command == "stats":
        _print(analytics.overview())
    elif args.command == "snapshot":
        _print(analytics.capture_snapshot(source="cli"))
    elif args.command == "import":
        synthetic = True if args.synthetic else (False if args.real else None)
        _print(import_jobs(path=Path(args.path), source=args.source, is_synthetic=synthetic, triggered_by="cli"))
    elif args.command == "run-source":
        _print(run_source(args.source, limit=args.limit, triggered_by="cli"))
    elif args.command == "run-all":
        _print(run_enabled_sources(limit=args.limit, triggered_by="cli"))
    elif args.command == "reset":
        db = database.get_db()
        for name in (
            database.JOBS,
            database.COMPANIES,
            database.SKILLS,
            database.OCCUPATIONS,
            database.SOURCES,
            database.SNAPSHOTS,
            database.LOGS,
        ):
            db[name].drop()
        _print({"reset": True})
    else:
        parser.print_help()
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
