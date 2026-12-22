import { CheckCircle2, ExternalLink, FileUp, ShieldAlert, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { SectionCard } from '../components/SectionCard';
import { useSources } from '../hooks/useApi';
import { formatDateTime, formatNumber, humanize } from '../utils/format';

const statusTone = (status?: string) => {
  if (status === 'authorized_public_feed') return 'brand' as const;
  if (status === 'authorized_local_import') return 'blue' as const;
  if (status === 'synthetic_demo_data') return 'amber' as const;
  return 'red' as const;
};

const runTone = (status?: string) => {
  if (status === 'success') return 'brand' as const;
  if (status === 'failed' || status === 'error') return 'red' as const;
  if (status === 'partial') return 'amber' as const;
  return 'slate' as const;
};

export const SourcesPage = () => {
  const { data, isLoading, isError, error, refetch } = useSources();

  if (isLoading) return <LoadingBlock label="Loading source registry…" />;
  if (isError) return <ErrorBlock message={(error as Error)?.message || 'Unable to load sources'} onRetry={() => refetch()} />;
  if (!data?.length) return <EmptyBlock title="No sources configured" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Governance</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Data sources</h2>
          <p className="mt-1 max-w-3xl text-sm text-ink-500">
            Only public, publisher-provided feeds and operator-supplied files are collected. No authentication
            bypassing, CAPTCHA solving, or candidate-data scraping is performed. Review compliance notes before enabling
            a source.
          </p>
        </div>
        <Link to="/settings" className="btn-primary">Run ingestion</Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {data.map((source) => {
          const compliance = statusTone(source.complianceStatus);
          const Icon = source.complianceStatus === 'unavailable' ? XCircle : source.complianceStatus === 'synthetic_demo_data' ? ShieldAlert : CheckCircle2;
          return (
            <article key={source.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${source.complianceStatus === 'unavailable' ? 'bg-red-50 text-red-600' : source.complianceStatus === 'synthetic_demo_data' ? 'bg-amber-50 text-amber-600' : 'bg-brand-50 text-brand-700'}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ink-950">{source.name}</h3>
                    <p className="text-xs text-ink-500">{humanize(source.type)}</p>
                  </div>
                </div>
                <Badge tone={compliance}>{humanize(source.complianceStatus)}</Badge>
              </div>

              <p className="mt-3 flex-1 text-xs leading-relaxed text-ink-600">{source.notes || 'No compliance notes recorded.'}</p>

              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-ink-100 pt-3 text-xs">
                <div><dt className="text-ink-500">Automated collection</dt><dd className="font-medium text-ink-900">{source.automatedCollectionAllowed ? 'Allowed' : 'Disabled'}</dd></div>
                <div><dt className="text-ink-500">Last run</dt><dd className="font-medium text-ink-900">{source.lastRunAt ? formatDateTime(source.lastRunAt) : 'Never'}</dd></div>
                <div><dt className="text-ink-500">Last status</dt><dd><Badge tone={runTone(source.lastStatus)}>{humanize(source.lastStatus || 'never_run')}</Badge></dd></div>
                <div><dt className="text-ink-500">Collected rows</dt><dd className="font-medium text-ink-900">{formatNumber(source.jobsCollected || 0)}</dd></div>
              </dl>

              {source.lastError && <p className="mt-2 rounded bg-red-50 px-2 py-1.5 text-xs text-red-700">{source.lastError}</p>}

              <div className="mt-4 flex flex-wrap gap-3 text-xs">
                {source.feedUrl && <a href={source.feedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">Public feed <ExternalLink className="h-3 w-3" /></a>}
                {source.robotsUrl && <a href={source.robotsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-500 hover:underline">robots.txt <ExternalLink className="h-3 w-3" /></a>}
                {source.termsUrl && <a href={source.termsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-500 hover:underline">Publisher site <ExternalLink className="h-3 w-3" /></a>}
              </div>
            </article>
          );
        })}
      </div>

      <SectionCard title="Collection policy" subtitle="How JMIT stays on the right side of the sources">
        <div className="grid gap-4 text-sm text-ink-600 md:grid-cols-2">
          <div>
            <h4 className="font-semibold text-ink-900">Authorised access only</h4>
            <p className="mt-1 text-xs leading-relaxed">Tanitjobs and Keejob publish public <code className="rounded bg-ink-100 px-1">llms-full.txt</code> feeds for machine consumption. JMIT reads those feeds and public Markdown detail pages with a configurable delay and a descriptive User-Agent.</p>
          </div>
          <div>
            <h4 className="font-semibold text-ink-900">No personal data</h4>
            <p className="mt-1 text-xs leading-relaxed">The platform collects vacancy content only. Candidate accounts, CVs, applications and recruiter-only pages are never accessed.</p>
          </div>
          <div>
            <h4 className="font-semibold text-ink-900">Deduplication</h4>
            <p className="mt-1 text-xs leading-relaxed">Repeated observations are recorded as duplicates rather than deleted, preserving provenance while analytics exclude them from demand counts.</p>
          </div>
          <div>
            <h4 className="font-semibold text-ink-900">Synthetic data transparency</h4>
            <p className="mt-1 text-xs leading-relaxed">Demo fixtures are permanently marked synthetic and surfaced in a banner. They are never presented as real market statistics.</p>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-ink-50 p-3 text-xs text-ink-500">
          <FileUp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>Need to import an authorised CSV/JSON export? Use <Link to="/settings" className="link">Settings & ingestion</Link>. The operator is responsible for ensuring the data may be used.</p>
        </div>
      </SectionCard>
    </div>
  );
};
