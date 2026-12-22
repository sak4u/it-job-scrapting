# API reference

Base URL (local): `http://localhost:3000/api` · Swagger UI: `/api/docs` · Data engine: `http://localhost:8000`.

All responses are JSON. Errors use NestJS/standard JSON error bodies.

## Authentication & keys

- **Admin JWT** — `POST /api/auth/login` with `{ "username": "...", "password": "..." }` returns `{ accessToken, ... }`. Send `Authorization: Bearer <token>` to `/api/auth/me` and protected ingestion routes.
- **Ingestion key** — protected routes also require `X-API-Key: <INGESTION_API_KEY>`.
- **Data engine** — write/operational endpoints (`/seed`, `/ingestion/*`, `/snapshot`) require `X-API-Key: <API_KEY>`.

## Public backend endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Service + MongoDB + data-engine status |
| GET | `/api/jobs` | Paginated job search. Query: `q` (search), `occupationId`, `skill` (slug), `governorate`, `city`, `company`, `companyId`, `source`, `contractType`, `experienceLevel`, `status` (`active` default, `expired`, `duplicate`, `all`), `dateFrom`, `dateTo`, `isSynthetic`, `includeSynthetic`, `needsReview`, `isRemote`, `salaryMin`, `salaryMax`, `sort` (`publishedAt` default, `collectedAt`, `salaryMin`, `originalTitle`, `companyName`, `occupationConfidence`), `order` (`desc` default, `asc`), `page`, `limit` |
| GET | `/api/jobs/:id` | Job detail with company and `skillNames`; 404 if missing |
| GET | `/api/occupations` | Occupations with active ad counts and review state (`q`, `includeZero`, `limit`) |
| GET | `/api/skills` | Skills with counts. Query: `q` (search), `limit`, `includeZero`, `technical`, `category`, `sort` (`count` default, `name`, `category`); response includes `total` (matching) and `catalogTotal` (active catalog) |
| GET | `/api/companies` | Companies with counts, governorates and occupations |
| GET | `/api/sources` | Compliance registry merged with last run status/counts |
| GET | `/api/analytics/overview` | Headline deduplicated counts, salary coverage, `dataMode`, latest collection time |
| GET | `/api/analytics/dashboard` | Bundle used by the dashboard page |
| GET | `/api/analytics/top-occupations` | `limit`, filters |
| GET | `/api/analytics/top-skills` | `limit`, `technicalOnly`, filters |
| GET | `/api/analytics/by-governorate` | Distribution across 24 governorates + Remote/Unknown |
| GET | `/api/analytics/experience-levels` | internship / junior / mid / senior / lead / unspecified |
| GET | `/api/analytics/top-companies` | `limit`, filters |
| GET | `/api/analytics/trends` | `granularity=month|week`, `includeSkills=true`, filters. Skill series always technical-only | 
| GET | `/api/analytics/salary-stats` | Per-currency monthly stats, sample size and reliability flag |
| GET | `/api/analytics/latest-jobs` | Recent active ads for dashboard/trends pages |
| GET | `/api/analytics/snapshots` | Recent market snapshots |

Analytics accept the common job filters (`occupationId`, `skill`, `governorate`, `source`, `contractType`, `experienceLevel`, `company`, `city`, `isSynthetic`, `needsReview`, `dateFrom`, `dateTo` where applicable) plus `limit`; see Swagger for the full query list. Contract values follow the taxonomy: `cdi`, `cdd`, `sivp`, `civp`, `internship`, `freelance`, `temporary`, `part_time`, `full_time`, `unspecified`.

## Protected ingestion endpoints (JWT + `X-API-Key`)

| Method | Path | Body |
|---|---|---|
| POST | `/api/ingestion/run` | JSON `{ "source": "tanitjobs", "limit": 10 }` or `{ "sources": ["tanitjobs","keejob"], "limit": 10 }` (all enabled if omitted) |
| POST | `/api/ingestion/import` | `multipart/form-data`: `file` (CSV/JSON), `source` (default `csv-import`), `isSynthetic` (`true/false`, optional) |
| GET | `/api/ingestion/logs?limit=20` | Recent source runs with stats/errors |

## Data engine endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | API + MongoDB ping |
| GET | `/sources` | — | Source registry |
| GET | `/stats/overview` | — | Engine-side overview |
| POST | `/seed` | `X-API-Key` | Ensure indexes + seed occupations/skills/sources |
| POST | `/ingestion/run` | `X-API-Key` | `{ "source"?: string, "sources"?: string[], "limit"?: 0..500 }` |
| POST | `/ingestion/import` | `X-API-Key` | multipart `file`, `source`, `is_synthetic` |
| GET | `/ingestion/logs?limit=20` | `X-API-Key` | Recent run logs |
| POST | `/snapshot` | `X-API-Key` | Capture market snapshot |

## Example: job search

```bash
curl 'http://localhost:3000/api/jobs?q=react&governorate=Tunis&contractType=cdi&page=1&limit=10'
```

Response items include `originalTitle`, `normalizedTitle`, `companyName`, `governorate`, `city`, `skills`, `skillNames`, `experienceLevel`, `contractType`, salary fields, `source`, `status`, `needsReview`, `isSynthetic`, `publishedAt`, `url`.
