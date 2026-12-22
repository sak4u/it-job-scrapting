# Architecture

## Components

| Component | Tech | Responsibility |
|---|---|---|
| `frontend` | React 18, TypeScript, Vite 6, Tailwind, React Query, Recharts | API-driven dashboards; nginx serves static bundle and proxies `/api` |
| `backend` | NestJS 11, Mongoose 8, Swagger | Public read API, admin auth, ingestion proxy, health checks |
| `data-engine` | Python 3.11+, FastAPI, httpx, BeautifulSoup, pandas, RapidFuzz | Collection, normalisation, classification, dedupe, persistence, analytics, snapshots |
| `scheduler` | APScheduler | Daily collection in UTC; controlled by `SCHEDULE_ENABLED` |
| `celery-worker` / `celery-beat` | Celery + Redis | Optional profile (`--profile celery`) alternative scheduling path |
| `mongo` | MongoDB 7 | Primary store (jobs, reference catalogs, companies, snapshots, logs) |
| `redis` | Redis 7.4 | Celery broker / result backend |

## Data flow

1. A connector returns `RawJob` records plus a report (`fetched`, `skipped`, `errors`, metadata).
2. `pipeline/normalize.py` cleans titles, classifies occupation, resolves governorate, extracts experience, contract types, skills and salary, computes canonical URL and content hash.
3. `pipeline/dedupe.py` applies rules in order: same source+external id → update; canonical URL; content hash; fuzzy title+description within company/governorate (±7 days). Duplicates are stored with `status: "duplicate"` and `duplicateOf` and excluded from market statistics.
4. `pipeline/ingest.py` upserts company, inserts/updates job documents, recomputes company job counts, updates source stats/logs and captures a snapshot.
5. `analytics.py` aggregates directly from MongoDB. The NestJS backend also computes equivalent API responses using its own aggregation pipelines so the UI never depends on a single service tier.

## Backend modules

- `analytics` — overview, dashboard bundle, top occupations, top skills (technical-only option), by governorate, experience levels, top companies, trends (with top-5 technical skill series), salary stats, latest jobs, snapshots.
- `jobs` — paginated search/filter/sort, detail with populated company and skill names, related jobs.
- `skills`, `occupations`, `companies` — reference/read models with aggregated counts.
- `sources` — compliance registry merged with latest run stats.
- `ingestion` — protected proxy to the data engine (`run`, multipart `import`, `logs`).
- `authentication` — JWT login + `/me`; credentials from environment (`ADMIN_USERNAME`, `ADMIN_PASSWORD`).
- `health` — MongoDB and data-engine reachability.

## Data engine modules

- `app/connectors/` — `feeds.py` (Tanitjobs, Keejob public feeds + Markdown details; ANETI unavailable stub), `file_import.py` (CSV/JSON), `markdown.py` parsing, `base.py` polite HTTP client (rate limit, retries, UA) and `is_it_title` filter.
- `app/taxonomy/` — occupations, skills, Tunisian governorates (FR/EN/AR aliases), seeding documents.
- `app/pipeline/` — normalisation, dedupe, ingestion.
- `app/analytics.py`, `app/snapshots` support, `app/scheduler.py`, `app/celery_app.py`, `app/cli.py`, `app/api.py`.

## Analytics definitions

- `totalCollected` = all stored job documents (including duplicates/expired); `totalAdvertisements` = collected minus duplicate rows; active/expired split only among deduplicated advertisements.
- Trends count active advertisements with a published date, bucketed by month or ISO week; top technical skills are matched against the active filter and restricted to technical taxonomy entries.
- Salary stats consider active advertisements with a salary value, normalise annual values to monthly, report currencies separately and set `reliable: false` when fewer than 5 values are available.
- `dataMode`: `demo` (active synthetic ads only), `live` (active real ads only), `mixed` (both). With zero active advertisements the API reports `live`/`demo` per counts, and the UI renders an explicit empty state instead of charts.
- `latestSnapshot` is captured after each ingestion unless disabled; snapshots store headline counts and breakdowns.

## Governance & security notes

- No secrets are hardcoded in production paths; defaults in Compose and `.env.example` are development-only and must be replaced.
- Ingestion routes require a valid admin JWT (UI login) **and** an ingestion API key (`X-API-Key`). The browser stores the ingestion key in `sessionStorage` only; admin JWT in `localStorage` with expiry handling.
- The data engine and backend bind to localhost in development; Compose exposes only the intended ports.
- Multi-stage Dockerfiles run the backend as the non-root `node` user; the data engine image runs as UID 10001; the frontend is served by nginx.
