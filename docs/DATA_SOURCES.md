# Data sources, compliance and collection rules

JMIT automates data collection **only** where a publisher exposes a public machine-readable feed or an explicit compliance review allows it. The registry lives in `data-engine/app/sources.py` and is exposed via `/sources` and the Sources page.

## Registered sources (reviewed 2026-12-22)

| ID | Source | Method | Status | Automated |
|---|---|---|---|---|
| `tanitjobs` | Tanitjobs | Public `https://www.tanitjobs.com/llms-full.txt` feed + linked Markdown detail pages | `authorized_public_feed` | Yes (when in `LIVE_SOURCES`) |
| `keejob` | Keejob | Public `https://www.keejob.com/llms-full.txt` feed + linked Markdown detail pages | `authorized_public_feed` | Yes (when in `LIVE_SOURCES`) |
| `aneti` | ANETI | No reachable public feed/API during review | `unavailable` | No (explicit skipped result) |
| `demo-fixture` | Synthetic fixtures | Bundled `samples/synthetic_jobs.csv|json` | `synthetic_demo_data` | No (import only) |
| `csv-import` | CSV upload | Operator-provided file | `authorized_local_import` | No (import only) |
| `json-import` | JSON upload | Operator-provided file | `authorized_local_import` | No (import only) |

## Collector rules

- Read only the published `llms-full.txt` feeds and Markdown detail links contained in them. No search result pages, pagination, authenticated pages, candidate CVs, profiles or application endpoints.
- Send an identifying `User-Agent` (`HTTP_USER_AGENT`, set a real contact before heavy use), obey a configurable delay (`COLLECTOR_RATE_LIMIT_SECONDS`, default 1.2s), retry politely on transient errors and honour `Retry-After` on HTTP 429.
- Cap detail page fetches per run (`COLLECTOR_MAX_DETAILS_PER_RUN`, default 80; request `limit` capped at 500).
- Pre-filter listings with a precision-oriented `is_it_title` check (word-boundary matching with explicit exclusions for sales, electrical/industrial automation, automotive reception, etc.). Items that pass but are ambiguous are stored with `needsReview: true` and are not forced into a category.
- Source runs are logged in `ingestion_logs` (stats, errors, connector metadata) and surfaced in the UI.

## Adding a source — checklist

1. Document the legal/robots/terms basis and date. Prefer an official API, public feed or explicit permission.
2. Add an entry to `SOURCE_DEFINITIONS` with `complianceStatus`, `automatedCollectionAllowed`, URLs and notes.
3. Implement a connector under `app/connectors/` subclassing `BaseConnector` (`collect(limit)` → `CollectedJobs` with `RawJob`s and `ConnectorReport`). Register it in `registry.py`.
4. Add parsing unit tests with saved fixtures; never depend on live network in tests.
5. Keep the source disabled by default until reviewed; enable via `LIVE_SOURCES`.

## Synthetic demo data

`samples/synthetic_jobs.csv` contains 70 generated rows (68 non-duplicate documents: 67 active, 1 expired, 2 duplicates; 42 with salary mention) designed to exercise the pipeline. They are marked `isSynthetic: true` on import when using the UI/CLI flag (`isSynthetic=true` / `--synthetic`) or when the file rows carry `is_synthetic=true`. The dashboard shows a visible demo warning and `dataMode: "demo"`/`"mixed"`.
