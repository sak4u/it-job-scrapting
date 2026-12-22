# Operations runbook

## Docker Compose deployment

```bash
cp .env.example .env          # replace all development secrets
docker compose -f infrastructure/docker-compose.yml up -d --build
docker compose -f infrastructure/docker-compose.yml ps
```

Services and default host ports: frontend `8080`, backend `3000`, data-engine `8000`, MongoDB `27017`, Redis `6379`. The frontend nginx proxies `/api/` to `backend:3000`; `VITE_API_BASE_URL=/api` is baked at build time for that setup.

Optional Celery workers: `docker compose -f infrastructure/docker-compose.yml --profile celery up -d celery-worker celery-beat`.

> Verified: images build and the stack starts healthy; a synthetic import via the nginx proxy produced 68 deduplicated advertisements, 67 active, 2 duplicates, 1 expired and a captured snapshot.
>
> On the build machine, snap-confined Docker later refused `stop`/`kill` calls on started containers (`permission denied`) during teardown — an environment/daemon issue, not an application error. If you hit it, restart Docker or stop the containers from a host shell with sufficient privileges.

## First run

1. Open the UI (Settings & ingestion) or call `POST /api/auth/login` to obtain a JWT.
2. Seed/import the labelled demo dataset (`source=demo-fixture`, `isSynthetic=true`) or run a small live collection (`{"source":"tanitjobs","limit":10}`).
3. Check Sources for compliance status and last run logs; check Dashboard for `dataMode` and metrics.

## Scheduling

- APScheduler service runs daily at `SCHEDULE_CRON_HOUR:SCHEDULE_CRON_MINUTE` UTC when `SCHEDULE_ENABLED=true` (Compose sets it for the scheduler service). It calls `run_enabled_sources` (bounded by `COLLECTOR_MAX_DETAILS_PER_RUN`) and snapshots after ingest.
- Celery alternative: `celery-worker` executes tasks from `app/celery_app.py`; `celery-beat` schedules them. Enable via the `celery` Compose profile and configure `REDIS_URL`.

## Backups & restore

```bash
# Backup
docker compose -f infrastructure/docker-compose.yml exec -T mongo \
  mongodump --archive --gzip --db jmit > backups/jmit-$(date +%F).gz
# Restore
docker compose -f infrastructure/docker-compose.yml exec -T mongo \
  mongorestore --archive --gzip --drop < backups/jmit-$(date +%F).gz
```

Collections: `jobs`, `companies`, `skills`, `occupations`, `sources`, `market_snapshots`, `ingestion_logs`. Index creation is automatic via `ensure_indexes` (data engine). The backend runs with `autoIndex: false`, so the data engine/seed must create indexes.

## Reset data (destructive)

```bash
cd data-engine
MONGO_URI=mongodb://127.0.0.1:27017/jmit .venv/bin/python -m app.cli reset --yes
MONGO_URI=mongodb://127.0.0.1:27017/jmit .venv/bin/python -m app.cli import ../samples/synthetic_jobs.csv --source demo-fixture --synthetic
```

## CLI reference (`data-engine`)

```bash
python -m app.cli seed
python -m app.cli sources
python -m app.cli stats
python -m app.cli snapshot
python -m app.cli import <path> [--source ID] [--synthetic|--real]
python -m app.cli run-source tanitjobs --limit 10
python -m app.cli run-all --limit 10
python -m app.cli reset --yes
```

## Tests

```bash
cd data-engine && .venv/bin/python -m pytest                  # 61 tests; integration uses isolated jmit_test DB and skips without MongoDB
cd backend && npm test && npm run typecheck && npm run build  # 16 Jest tests + build
cd frontend && npm test && npm run build                      # 10 Vitest tests + tsc + Vite build
```

Integration tests refuse to run against the `jmit` database. To run only unit tests offline: `.venv/bin/python -m pytest -m "not integration"`.

## Troubleshooting

| Symptom | Check |
|---|---|
| Dashboard shows no data | Run seed + import via UI/API; check `/api/health` and data-engine `/health` |
| `dataMode: demo` after importing demo CSV | Expected; synthetic data is labelled until real live/imported data is added (`mixed` if both) |
| Ingestion returns 401 | Send both valid admin JWT (`Authorization: Bearer`) and `X-API-Key`; ensure `INGESTION_API_KEY` matches backend and `DATA_ENGINE_API_KEY` matches engine `API_KEY` |
| Source run returns `skipped` | Source not in `LIVE_SOURCES` (e.g. `aneti` is intentionally unavailable) |
| `Cannot stop container ... permission denied` | Snap Docker daemon permission issue; restart Docker or use privileged stop |
| Backend starts then exits | Ensure MongoDB is reachable and `ensure_indexes` has run; inspect `JWT_SECRET`, `DATA_ENGINE_URL` and env values |
| Python upload fails on startup | `python-multipart` is in `requirements.txt`; reinstall dependencies |
