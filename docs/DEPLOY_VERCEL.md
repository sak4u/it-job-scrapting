# Deploying JMIT to Vercel

Vercel hosts the React SPA and the NestJS API (as a serverless function via `api/index.js`).
The Python data engine and MongoDB run outside Vercel.

## 1. Database — MongoDB Atlas

1. Create a cluster (M0 is enough to start) and a database user.
2. Network Access: allow `0.0.0.0/0` (Vercel functions use dynamic IPs) or Vercel static IPs on paid plans.
3. Create indexes and reference data once from your machine:
   ```bash
   cd data-engine
   MONGO_URI="mongodb+srv://USER:PASS@cluster.mongodb.net/jmit?retryWrites=true&w=majority" \
   MONGO_DB_NAME=jmit .venv/bin/python -m app.cli seed
   ```
4. Import job data (optional): `app.cli import ../samples/synthetic_jobs.csv --source demo-fixture --synthetic`.

The backend runs with `autoIndex: false`; indexes come from `app.cli seed`.

## 2. Backend — NestJS serverless entry

- `backend/src/serverless.ts` exports `getApp()`, which creates and caches the Nest application across invocations.
- `api/index.js` forwards Vercel requests to that cached app.
- `vercel.json` rewrites `/api/(.*)` to the function and serves `frontend/dist` for everything else, with SPA fallback to `/index.html`.
- The function includes `backend/dist/**` (`includeFiles`).

## 3. Environment variables (Vercel Project → Settings → Environment Variables)

| Name | Value |
|---|---|
| `MONGO_URI` (or `MONGODB_URI`) | `mongodb+srv://USER:PASS@cluster.mongodb.net/jmit?retryWrites=true&w=majority` |
| `MONGO_DB_NAME` (or `MONGODB_DB_NAME`) | `jmit` (defaults to `jmit` when the URI has no DB path) |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | random 32+ byte hex string |
| `JWT_EXPIRES_IN` | `12h` |
| `ADMIN_USERNAME` | e.g. `admin` |
| `ADMIN_PASSWORD` | strong password |
| `INGESTION_API_KEY` | strong key |
| `DATA_ENGINE_URL` | public HTTPS URL of the hosted data engine |
| `DATA_ENGINE_API_KEY` | must match `API_KEY` on the data engine |
| `CORS_ORIGINS` | `https://your-project.vercel.app` (or `*` if needed for previews) |
| `VITE_API_BASE_URL` | `/api` |

`VITE_API_BASE_URL` is baked at build time; redeploy after changing it. Same-origin `/api` needs no CORS.
`PORT` is not needed on Vercel.

## 4. Data engine (outside Vercel)

FastAPI + APScheduler/Celery is long-running and cannot run as a Vercel function. Host it on Render, Railway, Fly, a VPS or Docker with:

- `MONGO_URI` / `MONGO_DB_NAME` pointing to the same Atlas database
- `API_KEY` equal to `DATA_ENGINE_API_KEY`
- `DATA_ENGINE_PORT=8000` (or the host's injected port)
- `LIVE_SOURCES`, `SCHEDULE_ENABLED`, etc. as needed

Note: Vercel functions time out at 60s (Hobby) / 300s (Pro) and accept at most 4.5 MB request bodies.
Backend ingestion proxies (`POST /api/ingestion/run` waits up to 600s, import up to 180s) can exceed that,
so trigger long crawls on the data-engine host rather than through the Vercel API.

## 5. Deploy

```bash
npx vercel          # preview
npx vercel --prod   # production
```

Or connect the Git repository in the Vercel dashboard. Build commands are defined in `vercel.json`.
