"""Connector registry."""
from __future__ import annotations

from .base import BaseConnector, CollectedJobs
from .feeds import AnetiConnector, KeejobConnector, TanitjobsConnector
from .file_import import FileImportConnector

LIVE_CONNECTORS: dict[str, type[BaseConnector]] = {
    "tanitjobs": TanitjobsConnector,
    "keejob": KeejobConnector,
    "aneti": AnetiConnector,
}


def get_connector(source_id: str, **kwargs) -> BaseConnector:
    if source_id not in LIVE_CONNECTORS:
        raise KeyError(f"Unknown live source: {source_id}")
    return LIVE_CONNECTORS[source_id](**kwargs)


def connector_catalog() -> list[dict]:
    catalog = []
    for source_id, cls in LIVE_CONNECTORS.items():
        instance = cls(rate_limit_seconds=0)
        catalog.append(instance.compliance.to_document())
    return catalog


def run_connector(source_id: str, limit: int | None = None, **kwargs) -> CollectedJobs:
    connector = get_connector(source_id, **kwargs)
    return connector.collect(limit=limit)


__all__ = [
    "BaseConnector",
    "CollectedJobs",
    "FileImportConnector",
    "LIVE_CONNECTORS",
    "connector_catalog",
    "get_connector",
    "run_connector",
]
