import { useMutation, useQuery } from '@tanstack/react-query';
import { Activity, KeyRound, LogOut, Play, RefreshCw, Server, UploadCloud } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { endpoints, getErrorMessage } from '../api/client';
import { Badge } from '../components/Badge';
import { SectionCard } from '../components/SectionCard';
import { useAuth } from '../context/AuthContext';
import { useHealth, useOverview } from '../hooks/useApi';
import type { IngestionResult } from '../types/api';
import { formatDateTime, formatNumber, humanize } from '../utils/format';

const KEY_STORAGE = 'jmit-ingestion-key';

const StatsGrid = ({ result }: { result: IngestionResult }) => {
  const stats = result.stats || result.connector?.stats;
  if (!stats) return null;
  const entries: [string, number | undefined][] = [
    ['Fetched', stats.fetched],
    ['Inserted', stats.inserted],
    ['Updated', stats.updated],
    ['Duplicates', stats.duplicates],
    ['Needs review', stats.needsReview],
    ['Expired', stats.expired],
    ['Rejected', stats.rejected],
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {entries.map(([label, value]) => (
        <div key={label} className="rounded-lg bg-ink-50 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">{label}</p>
          <p className="text-lg font-semibold text-ink-950">{formatNumber(value || 0)}</p>
        </div>
      ))}
    </div>
  );
};

export const SettingsPage = () => {
  const auth = useAuth();
  const health = useHealth();
  const overview = useOverview();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem(KEY_STORAGE) || '');
  const [source, setSource] = useState('tanitjobs');
  const [limit, setLimit] = useState('20');
  const [file, setFile] = useState<File | null>(null);
  const [isSynthetic, setIsSynthetic] = useState(false);
  const [runResult, setRunResult] = useState<IngestionResult | null>(null);
  const [importResult, setImportResult] = useState<IngestionResult | null>(null);

  const logs = useQuery({
    queryKey: ['ingestion-logs', apiKey],
    queryFn: () => endpoints.ingestionLogs(apiKey, 12),
    enabled: Boolean(apiKey),
    retry: false,
    staleTime: 15_000,
  });

  const runMutation = useMutation({
    mutationFn: () => endpoints.runIngestion(apiKey, { source, limit: Number(limit) || 20 }),
    onSuccess: (result) => {
      setRunResult(result);
      logs.refetch();
      overview.refetch();
    },
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose a CSV or JSON file first.');
      const form = new FormData();
      form.append('file', file);
      form.append('source', file.name.toLowerCase().endsWith('.json') ? 'json-import' : 'csv-import');
      form.append('isSynthetic', String(isSynthetic));
      return endpoints.importJobs(apiKey, form);
    },
    onSuccess: (result) => {
      setImportResult(result);
      logs.refetch();
      overview.refetch();
    },
  });

  const saveKey = (value: string) => {
    setApiKey(value);
    if (value) sessionStorage.setItem(KEY_STORAGE, value);
    else sessionStorage.removeItem(KEY_STORAGE);
  };

  const submitLogin = async (event: FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      await auth.login(username.trim(), password);
      setPassword('');
    } catch (error) {
      setLoginError(getErrorMessage(error));
    } finally {
      setLoggingIn(false);
    }
  };

  const canIngest = Boolean(auth.token && apiKey);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Administration</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Settings & ingestion</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Run authorised collectors, import operator-provided files, and inspect ingestion logs. Ingestion requires an
          admin session and the engine API key. Keys are kept in this browser session only.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><Activity className="h-3.5 w-3.5" aria-hidden /> Backend</p>
          <p className="mt-2 text-lg font-semibold text-ink-950">{health.isError ? 'Unreachable' : health.data?.status === 'ok' ? 'Healthy' : 'Degraded'}</p>
          <p className="mt-1 text-xs text-ink-500">MongoDB: {health.data?.services.mongodb.ready ? 'connected' : 'unavailable'}</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><Server className="h-3.5 w-3.5" aria-hidden /> Data engine</p>
          <p className="mt-2 text-lg font-semibold text-ink-950">{health.data?.services.dataEngine.reachable ? 'Reachable' : 'Unreachable'}</p>
          <p className="mt-1 text-xs text-ink-500">Ingestion proxy via NestJS</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Dataset</p>
          <p className="mt-2 text-lg font-semibold text-ink-950">{formatNumber(overview.data?.activeAdvertisements || 0)} active ads</p>
          <p className="mt-1 text-xs text-ink-500">{overview.data?.dataMode ? humanize(overview.data.dataMode) : '—'} mode · {formatNumber(overview.data?.syntheticAdvertisements || 0)} synthetic</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Admin session" subtitle="JWT authentication for administrative actions">
          {auth.token ? (
            <div>
              <p className="text-sm text-ink-700">Signed in as <span className="font-semibold text-ink-950">{auth.user?.username || 'admin'}</span> ({auth.user?.role || 'admin'}).</p>
              <button type="button" className="btn-secondary mt-4" onClick={auth.logout}><LogOut className="h-4 w-4" /> Sign out</button>
            </div>
          ) : (
            <form onSubmit={submitLogin} className="space-y-3">
              <div>
                <label className="label" htmlFor="admin-username">Username</label>
                <input id="admin-username" className="input" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" />
              </div>
              <div>
                <label className="label" htmlFor="admin-password">Password</label>
                <input id="admin-password" type="password" className="input" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
              </div>
              {loginError && <p className="rounded bg-red-50 px-2 py-1.5 text-xs text-red-700">{loginError}</p>}
              <button type="submit" className="btn-primary" disabled={loggingIn || !password}>
                {loggingIn ? 'Signing in…' : 'Sign in'}
              </button>
              <p className="text-[11px] text-ink-400">Credentials are configured with ADMIN_USERNAME / ADMIN_PASSWORD on the backend. No default credentials are displayed here.</p>
            </form>
          )}
        </SectionCard>

        <SectionCard title="Ingestion API key" subtitle="Sent as X-API-Key; stored in sessionStorage only">
          <label className="label" htmlFor="ingestion-key"><KeyRound className="mr-1 inline h-3 w-3" aria-hidden /> Engine API key</label>
          <input id="ingestion-key" type="password" className="input" placeholder="Paste INGESTION_API_KEY…" value={apiKey} onChange={(event) => saveKey(event.target.value)} autoComplete="off" />
          <p className="mt-2 text-[11px] leading-relaxed text-ink-400">
            The backend forwards this key to the Python data engine. It is never written to localStorage or logs. In
            production, inject it through a secrets manager and prefer short-lived credentials.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={auth.token ? 'brand' : 'amber'}>{auth.token ? 'Admin session active' : 'Sign in required'}</Badge>
            <Badge tone={apiKey ? 'brand' : 'slate'}>{apiKey ? 'API key set' : 'API key missing'}</Badge>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Run an authorised collector" subtitle="Live feeds only; details are rate-limited and capped">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            Source
            <select className="input mt-1 sm:w-44" value={source} onChange={(event) => setSource(event.target.value)}>
              <option value="tanitjobs">Tanitjobs</option>
              <option value="keejob">Keejob</option>
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            Detail limit
            <input type="number" min={0} max={500} className="input mt-1 w-28" value={limit} onChange={(event) => setLimit(event.target.value)} />
          </label>
          <button
            type="button"
            className="btn-primary"
            disabled={!canIngest || runMutation.isPending}
            onClick={() => runMutation.mutate()}
          >
            <Play className="h-4 w-4" /> {runMutation.isPending ? 'Collecting…' : 'Run collector'}
          </button>
          {!canIngest && <p className="text-xs text-amber-700">Sign in and provide the API key to enable ingestion.</p>}
        </div>
        {runMutation.isError && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-xs text-red-700">{getErrorMessage(runMutation.error)}</p>}
        {runResult && (
          <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink-950">Collector finished: {humanize(runResult.status)}</p>
              <span className="text-xs text-ink-500">{runResult.runId || ''}</span>
            </div>
            <StatsGrid result={runResult} />
            {runResult.errors && runResult.errors.length > 0 && (
              <ul className="mt-2 list-inside list-disc text-xs text-amber-800">{runResult.errors.map((item) => <li key={item}>{item}</li>)}</ul>
            )}
          </div>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
          Live runs depend on external network availability and publisher rate limits. A successful run may return zero
          rows if the feed is unchanged; that is not an error.
        </p>
      </SectionCard>

      <SectionCard title="Import CSV or JSON" subtitle="Operator-provided export with provenance preserved">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            File
            <input type="file" accept=".csv,.json,text/csv,application/json" className="input mt-1 file:mr-2 file:rounded file:border-0 file:bg-ink-100 file:px-2 file:py-1 file:text-xs" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          </label>
          <label className="inline-flex items-center gap-1.5 pb-2 text-xs text-ink-600">
            <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={isSynthetic} onChange={(event) => setIsSynthetic(event.target.checked)} />
            Mark all rows as synthetic
          </label>
          <button type="button" className="btn-secondary" disabled={!canIngest || !file || importMutation.isPending} onClick={() => importMutation.mutate()}>
            <UploadCloud className="h-4 w-4" /> {importMutation.isPending ? 'Importing…' : 'Import file'}
          </button>
        </div>
        {importMutation.isError && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-xs text-red-700">{getErrorMessage(importMutation.error)}</p>}
        {importResult && (
          <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50/50 p-4">
            <p className="text-sm font-semibold text-ink-950">Import finished: {humanize(importResult.status)}</p>
            <StatsGrid result={importResult} />
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recent ingestion runs"
        subtitle="Read directly from the data engine's audit log"
        action={<button type="button" className="btn-ghost text-xs" disabled={!apiKey || logs.isFetching} onClick={() => logs.refetch()}><RefreshCw className={`h-3.5 w-3.5 ${logs.isFetching ? 'animate-spin' : ''}`} /> Refresh</button>}
      >
        {!apiKey ? (
          <p className="text-sm text-ink-500">Enter the ingestion API key to load logs.</p>
        ) : logs.isLoading ? (
          <p className="text-sm text-ink-500">Loading logs…</p>
        ) : logs.isError ? (
          <p className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">{getErrorMessage(logs.error)}</p>
        ) : !logs.data?.length ? (
          <p className="text-sm text-ink-500">No ingestion runs recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Run</th><th>Source</th><th>Mode</th><th>Status</th><th>Started</th><th className="text-right">Fetched</th><th className="text-right">Inserted</th><th className="text-right">Duplicates</th><th>Errors</th></tr></thead>
              <tbody>
                {logs.data.map((log) => (
                  <tr key={log.runId}>
                    <td className="font-mono text-[10px] text-ink-500">{log.runId.slice(0, 8)}</td>
                    <td>{log.source}</td>
                    <td className="text-ink-500">{log.mode}</td>
                    <td><Badge tone={log.status === 'success' ? 'brand' : log.status === 'failed' ? 'red' : 'amber'}>{humanize(log.status)}</Badge></td>
                    <td className="whitespace-nowrap text-xs">{formatDateTime(log.startedAt)}</td>
                    <td className="text-right">{formatNumber(log.stats?.fetched || 0)}</td>
                    <td className="text-right">{formatNumber(log.stats?.inserted || 0)}</td>
                    <td className="text-right">{formatNumber(log.stats?.duplicates || 0)}</td>
                    <td className="max-w-[220px] text-xs text-ink-500">{log.errors?.length ? log.errors.join('; ') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Operational notes" subtitle="What this platform does and does not claim">
        <ul className="list-inside list-disc space-y-1.5 text-xs leading-relaxed text-ink-600">
          <li>All analytics are computed from the MongoDB dataset exposed by the API; the frontend has no fallback mock charts.</li>
          <li>Synthetic fixtures are flagged in every relevant view and excluded from real-market claims.</li>
          <li>Salary analytics use explicit salary ranges only, normalised to monthly values; missing data is excluded, never zero-filled.</li>
          <li>“Advertisements” are counted after deduplication; they are not unique vacancies or job openings.</li>
          <li>API documentation is available at <a href="/api/docs" target="_blank" rel="noreferrer" className="link">/api/docs</a>.</li>
        </ul>
      </SectionCard>
    </div>
  );
};
