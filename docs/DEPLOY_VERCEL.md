# Deploy to Vercel

The Vercel project serves:

- the React frontend (static files from `frontend/dist`);
- the NestJS backend as one Node serverless function at `/api/*`.

The Python data engine and MongoDB are not part of the Vercel deployment. Run the data engine locally or on a server, and use a hosted MongoDB such as MongoDB Atlas.

## 1. Create a MongoDB database

1. Create a free MongoDB Atlas cluster.
2. Add a database user and allow connections from `0.0.0.0/0` (Vercel functions use changing IP addresses).
3. Copy the connection string and add the database name: `mongodb+srv://USER:PASSWORD@HOST/jmit?retryWrites=true&w=majority`.

## 2. Load data into the database

Run these commands from the project folder. Use your Atlas connection string.

```bash
cd data-engine
MONGO_URI="mongodb+srv://USER:PASSWORD@HOST/jmit?retryWrites=true&w=majority" \
  API_KEY=dev-engine-key LIVE_SOURCES=tanitjobs,keejob \
  COLLECTOR_MAX_DETAILS_PER_RUN=500 COLLECTOR_RATE_LIMIT_SECONDS=1.2 \
  HTTP_USER_AGENT='JMIT-JobMarketIntelligence/1.0 (+research project; contact: your-email)' \
  .venv/bin/python -m app.cli run-all
```

This creates the indexes, seeds the sources and collects live advertisements.

## 3. Deploy with the Vercel dashboard

1. Import the GitHub repository `sak4u/it-job-scrapting`.
2. Keep the root directory as the repository root. `vercel.json` sets the install command, build command and output directory.
3. Add these environment variables in **Settings → Environment Variables**:

| Name | Value |
|---|---|
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `CORS_ORIGINS` | `https://YOUR-PROJECT.vercel.app` or `*` |
| `JWT_SECRET` | A long random string |
| `ADMIN_USERNAME` | Admin username |
| `ADMIN_PASSWORD` | Strong admin password |
| `INGESTION_API_KEY` | Random key for ingestion endpoints |
| `DATA_ENGINE_URL` | Public URL of a running data engine, or `http://localhost:8000` |
| `DATA_ENGINE_API_KEY` | Must match `API_KEY` of the data engine |

4. Click **Deploy**.

## 4. Deploy with the Vercel CLI

```bash
npx vercel login
npx vercel --prod
```

Set the same environment variables when the CLI asks, or add them with `npx vercel env add`.

## Notes

- The serverless function has a 60-second limit. Read APIs work well. Long live collection runs must use the data engine, not Vercel.
- The Settings page can run ingestion only when `DATA_ENGINE_URL` points to a public data engine.
- The frontend calls `/api` on the same domain. The rewrite in `vercel.json` sends these requests to the NestJS function.
- `backend/src/serverless.ts` caches the NestJS app so warm invocations reuse the MongoDB connection.
