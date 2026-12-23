# JMIT — Tunisian IT Job Market Intelligence

A full-stack platform that collects **authorised** Tunisian IT job advertisements, normalises French / English / Arabic content, deduplicates postings, computes market analytics and visualises everything in a web dashboard.

> **Data honesty:** the repository ships with a clearly labelled **synthetic demo dataset** (`samples/synthetic_jobs.csv`, 70 rows). It must never be presented as real market data. Real data only appears after you run an authorised live source or import a file you have the right to use. Every API response and UI page exposes the current data mode (`live`, `demo` or `mixed`; zero advertisements renders an explicit empty state).

## Features

- **Collection (Python data engine)** — connectors for publisher-provided public feeds only (Tanitjobs and Keejob `llms-full.txt` + Markdown detail pages), CSV/JSON import, compliance registry, source run logs, snapshots, APScheduler daily job and optional Celery workers.
- **Normalisation** — FR/EN/AR text normalisation, title cleaning (H/F, (se), casing), 21-occupation taxonomy with confidence + review flag, 179-skill taxonomy (technical + soft), 24 governorates + Remote/Unknown, experience, contract type, monthly salary extraction (TND/EUR/USD, annual → monthly), expiration status.
- **Deduplication & persistence** — same source/external id update, canonical URL, content hash, near-duplicate fuzzy match; companies upserted and job counts recomputed; MongoDB indexes + text search.
- **Analytics** — deduplicated counts, top occupations/skills/companies, governorate distribution, experience levels, monthly/weekly trends, salary statistics with minimum sample size guard, market snapshots, data-mode flags. Missing salary is excluded, never treated as zero.
- **Backend (NestJS + Mongoose)** — REST API under `/api`, Swagger at `/api/docs`, health checks, JWT admin login, ingestion guarded by `X-API-Key`, multipart import proxy, request validation.
- **Frontend (React + TypeScript + Vite + Tailwind + Recharts)** — 10 API-driven screens: Dashboard, Jobs explorer, Job detail, Occupations, Skills, Companies, Governorates interactive map, Trends & Salaries, Sources, Settings/Ingestion. Loading / empty / error states, data-mode banner, responsive layout, lazy-loaded routes.
- **Infrastructure** — Dockerfiles for all services, Docker Compose (MongoDB, Redis, data engine, scheduler, backend, nginx frontend, optional Celery), Nginx reverse proxy, `.env.example`.
- **Tests** — 16 backend Jest tests, 10 frontend Vitest tests, 61 Python pytest tests (unit + isolated MongoDB integration suite).

## Architecture

```
Tanitjobs / Keejob public feeds ─┐
Authorised CSV / JSON imports ───┤
Synthetic demo fixtures ─────────┤
                                 ▼
                     ┌────────────────────────┐
                     │  Python data engine    │  connectors → normalise → classify
                     │  FastAPI + CLI + sched │  → dedupe → MongoDB → analytics/snapshots
                     └───────────┬────────────┘
                                 │ MongoDB
                                 ▼
┌──────────────┐   /api   ┌────────────────┐   /api (nginx proxy)   ┌─────────────────┐
│ React SPA    │◀────────▶│ NestJS backend │◀───────────────────────▶│ Browser (user)  │
│ (nginx :80)  │          │  :3000         │                         └─────────────────┘
└──────────────┘          └───────┬────────┘
                                  │ X-API-Key + multipart
                                  ▼
                           Python data engine :8000
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md), [docs/API.md](docs/API.md), [docs/OPERATIONS.md](docs/OPERATIONS.md).

## Quick start (Docker Compose)

```bash
cp .env.example .env
# Review secrets in .env before exposing anything publicly.
docker compose -f infrastructure/docker-compose.yml up -d --build
```

- Dashboard: <http://localhost:8080>
- Backend API: <http://localhost:3000/api> · Swagger: <http://localhost:3000/api/docs>
- Data engine: <http://localhost:8000/health>
- Default admin credentials come from `ADMIN_USERNAME` / `ADMIN_PASSWORD` (change them).

Load the labelled demo dataset (UI: **Settings & ingestion**, or via API):

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"username":"admin","password":"admin-change-me"}' | jq -r .accessToken)
curl -s -X POST http://localhost:8080/api/ingestion/import \
  -H "Authorization: Bearer $TOKEN" -H 'X-API-Key: change-me-ingestion-key' \
  -F source=demo-fixture -F isSynthetic=true \
  -F file=@samples/synthetic_jobs.csv
```

Then open the Dashboard. Run a small live collection from Settings or with `POST /api/ingestion/run` (`{"source":"tanitjobs","limit":10}`); results are labelled **live**.

## Local development

Requirements: Node 22+, Python 3.11+ (tested with 3.14), MongoDB 7, optionally Redis, Docker.

```bash
# MongoDB (or use the Compose mongo service)
mongod --dbpath ./.mongo-data --port 27017

# Data engine API
cd data-engine
python -m venv .venv && .venv/bin/pip install -r requirements.txt
MONGO_URI=mongodb://127.0.0.1:27017/jmit API_KEY=dev-engine-key \
  .venv/bin/uvicorn app.api:app --port 8000

# Backend
cd backend && npm ci && npm run build
MONGO_URI=mongodb://127.0.0.1:27017/jmit PORT=3000 \
  JWT_SECRET=dev-jwt-secret ADMIN_USERNAME=admin ADMIN_PASSWORD=admin-change-me \
  INGESTION_API_KEY=dev-ingestion-key DATA_ENGINE_URL=http://127.0.0.1:8000 \
  DATA_ENGINE_API_KEY=dev-engine-key node dist/main.js

# Frontend
cd frontend && npm ci
# .env.local: VITE_API_BASE_URL=http://localhost:3000/api
npm run dev
```

Seed and import from the CLI (an alternative to the UI):

```bash
cd data-engine
MONGO_URI=mongodb://127.0.0.1:27017/jmit .venv/bin/python -m app.cli seed
MONGO_URI=mongodb://127.0.0.1:27017/jmit .venv/bin/python -m app.cli import ../samples/synthetic_jobs.csv --source demo-fixture --synthetic
MONGO_URI=mongodb://127.0.0.1:27017/jmit .venv/bin/python -m app.cli run-source tanitjobs --limit 5
```

## Tests & checks

```bash
# Python — unit tests + integration suite (auto-skips if MongoDB is unreachable; uses isolated jmit_test DB)
cd data-engine && .venv/bin/python -m pytest

# Backend — Jest unit tests, typecheck, production build
cd backend && npm test && npm run typecheck && npm run build

# Frontend — Vitest tests, typecheck + production build
cd frontend && npm test && npm run build
```

For a hosted deployment, see [docs/DEPLOY_VERCEL.md](docs/DEPLOY_VERCEL.md) (Vercel serves the React frontend and the NestJS API; the Python data engine and MongoDB Atlas run outside Vercel).

See [docs/OPERATIONS.md](docs/OPERATIONS.md) for runbooks, backups and troubleshooting.

## Configuration

All variables are documented in `.env.example`. Key ones:

| Variable | Purpose |
|---|---|
| `MONGO_URI`, `MONGO_DB_NAME` | MongoDB connection / database |
| `API_KEY` / `DATA_ENGINE_API_KEY` | Shared key between backend and data engine (must match) |
| `INGESTION_API_KEY` | Key required on protected backend ingestion endpoints |
| `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Admin login for ingestion UI/API |
| `LIVE_SOURCES` | Comma list of enabled live connectors (`tanitjobs,keejob`) |
| `COLLECTOR_RATE_LIMIT_SECONDS`, `COLLECTOR_MAX_DETAILS_PER_RUN` | Politeness / cost limits |
| `SCHEDULE_ENABLED`, `SCHEDULE_CRON_HOUR`, `SCHEDULE_CRON_MINUTE` | Scheduler (UTC) |
| `VITE_API_BASE_URL` | Frontend API base (`/api` in Docker, `http://localhost:3000/api` in dev) |

## Project layout

```
job-market-intelligence/
├── backend/            NestJS API (src/modules, src/schemas, tests)
├── data-engine/        Python engine (app/api.py, app/cli.py, connectors, pipeline, taxonomy, tests)
├── frontend/           React SPA (src/pages, src/components, tests, Tunisia GeoJSON)
├── infrastructure/     docker-compose.yml, nginx.conf
├── samples/            synthetic_jobs.csv / .json (labelled demo data)
├── scripts/            fetch_tunisia_geojson.py
├── docs/               architecture, sources & compliance, API, operations
└── .env.example
```

## Compliance & limitations

- Only **publisher-provided public feeds** with an explicit compliance review are automated. No search pages, accounts, CVs or application endpoints are accessed. ANETI is registered as unavailable (no reachable public feed at review time).
- Occupations are heuristic and may be flagged `needsReview`; counts are deduplicated **advertisements**, not unique vacancies.
- Salary analytics depend on explicit salary mentions; coverage is reported and small samples are marked unreliable. Currency conversion is intentionally not performed — currencies are reported separately.
- Synthetic data is always tagged (`isSynthetic`) and surfaced via `dataMode`. Do not use demo figures for real decisions.
- This project is an engineering prototype, not legal advice; verify each source's terms before enabling collection.
