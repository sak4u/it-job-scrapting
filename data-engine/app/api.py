"""Internal FastAPI service used by the NestJS backend and operators."""
from __future__ import annotations

import logging
from typing import Annotated, Any

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import analytics
from . import db as database
from .config import settings
from .pipeline.ingest import import_jobs, run_enabled_sources, run_source, seed_sources_only
from .sources import SOURCE_DEFINITIONS
from .utils import utcnow

logging.basicConfig(level=settings.log_level)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="JMIT Data Engine",
    version="1.0.0",
    description="Collection, normalisation, deduplication and analytics engine for JMIT.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def require_api_key(x_api_key: Annotated[str | None, Header()] = None) -> None:
    if not x_api_key or x_api_key != settings.api_key:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key")


class RunRequest(BaseModel):
    source: str | None = None
    sources: list[str] | None = None
    limit: int | None = Field(default=None, ge=0, le=500)


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok" if database.ping() else "degraded",
        "mongo": database.ping(),
        "service": "jmit-data-engine",
        "version": "1.0.0",
        "time": utcnow().isoformat(),
    }


@app.get("/sources")
def list_sources() -> list[dict[str, Any]]:
    db = database.get_db()
    docs = {doc["id"]: doc for doc in db[database.SOURCES].find({}, {"_id": 0})}
    result = []
    for definition in SOURCE_DEFINITIONS:
        merged = dict(definition)
        merged.update({k: v for k, v in docs.get(definition["id"], {}).items() if k not in merged})
        result.append(merged)
    return result


@app.post("/seed", dependencies=[Depends(require_api_key)])
def seed() -> dict:
    return seed_sources_only()


@app.post("/ingestion/run", dependencies=[Depends(require_api_key)])
def run_ingestion(request: RunRequest) -> dict:
    if request.source:
        result = run_source(request.source, limit=request.limit, triggered_by="api")
        return {"results": [result]}
    if request.sources:
        return {
            "results": [
                run_source(source, limit=request.limit, triggered_by="api") for source in request.sources
            ]
        }
    return {"results": run_enabled_sources(limit=request.limit, triggered_by="api")}


@app.post("/ingestion/import", dependencies=[Depends(require_api_key)])
def import_file_endpoint(
    file: UploadFile = File(...),
    source: str = Form("csv-import"),
    is_synthetic: bool | None = Form(None),
) -> dict:
    content = file.file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    filename = file.filename or "upload.csv"
    try:
        return import_jobs(
            content=content,
            filename=filename,
            source=source,
            is_synthetic=is_synthetic,
            triggered_by="api",
        )
    except Exception as exc:
        logger.exception("Import failed")
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/ingestion/logs", dependencies=[Depends(require_api_key)])
def logs(limit: int = Query(20, ge=1, le=100)) -> list[dict]:
    docs = list(
        database.get_db()[database.LOGS].find({}, {"_id": 0}).sort("startedAt", -1).limit(limit)
    )
    return docs


@app.post("/snapshot", dependencies=[Depends(require_api_key)])
def snapshot() -> dict:
    return analytics.capture_snapshot(database.get_db(), source="api")


@app.get("/stats/overview")
def stats_overview() -> dict:
    return analytics.overview(database.get_db())
