import { MapPin, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from '../components/charts';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { SectionCard } from '../components/SectionCard';
import { TunisiaMap } from '../components/TunisiaMap';
import { useGovernorates, useJobs } from '../hooks/useApi';
import { formatDate, formatNumber, formatPercent, humanize } from '../utils/format';

export const GovernoratesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = searchParams.get('governorate');
  const { data, isLoading, isError, error, refetch } = useGovernorates();
  const jobs = useJobs(selected ? { governorate: selected, limit: 6, status: 'active' } : { limit: 0 });

  const select = (governorate?: string) => {
    const next = new URLSearchParams(searchParams);
    if (governorate) next.set('governorate', governorate);
    else next.delete('governorate');
    setSearchParams(next, { replace: true });
  };

  if (isLoading) return <LoadingBlock label="Loading geographic demand…" />;
  if (isError) return <ErrorBlock message={(error as Error)?.message || 'Unable to load geographic analytics'} onRetry={() => refetch()} />;
  if (!data) return <EmptyBlock />;

  const governorateData = data.filter((item) => item.governorate !== 'Remote' && item.governorate !== 'Unknown');
  const topData = [...governorateData].sort((a, b) => b.count - a.count).slice(0, 12);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Geography</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Demand by governorate</h2>
          <p className="mt-1 max-w-3xl text-sm text-ink-500">
            Where are IT advertisements located? Click a governorate on the map or in the table to inspect local
            advertisements. Remote and unknown locations are shown separately and never merged into a governorate.
          </p>
        </div>
        {selected && (
          <button type="button" className="btn-secondary" onClick={() => select(undefined)}>
            <X className="h-4 w-4" aria-hidden /> Clear {selected}
          </button>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <SectionCard title="Tunisia demand map" subtitle="Active advertisements by governorate" className="xl:col-span-3">
          <TunisiaMap data={data} selected={selected} onSelect={(governorate) => select(governorate === selected ? undefined : governorate)} />
        </SectionCard>
        <SectionCard title="Top governorates" subtitle="Ranked by active advertisements" className="xl:col-span-2">
          {topData.length === 0 ? (
            <EmptyBlock title="No geographic data" />
          ) : (
            <div className="h-[390px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topData} layout="vertical" margin={{ left: 4, right: 24, top: 4, bottom: 4 }}>
                  <CartesianGrid horizontal={false} stroke="#eef2f6" />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="governorate" width={90} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f7fa' }} />
                  <Bar isAnimationActive={false} dataKey="count" name="Advertisements" fill="#0891b2" radius={[0, 4, 4, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Governorate table" subtitle="Click a row to filter advertisements">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr><th>Governorate</th><th className="text-right">Active ads</th><th>Share</th><th>Demand bar</th><th /></tr>
            </thead>
            <tbody>
              {[...data].sort((a, b) => b.count - a.count).map((item) => {
                const max = Math.max(1, ...data.map((entry) => entry.count));
                const isExtra = item.governorate === 'Remote' || item.governorate === 'Unknown';
                return (
                  <tr key={item.governorate} className={selected === item.governorate ? 'bg-brand-50/60' : ''}>
                    <td>
                      <button type="button" className="inline-flex items-center gap-1.5 font-medium text-ink-950 hover:text-brand-700" onClick={() => select(item.governorate === selected ? undefined : item.governorate)}>
                        <MapPin className="h-3.5 w-3.5 text-ink-400" aria-hidden />
                        {item.governorate}
                        {isExtra && <span className="text-[10px] uppercase tracking-wide text-ink-400">non-geographic</span>}
                      </button>
                    </td>
                    <td className="text-right font-semibold">{formatNumber(item.count)}</td>
                    <td className="text-ink-500">{formatPercent(item.percentage)}</td>
                    <td className="w-40">
                      <div className="h-1.5 rounded-full bg-ink-100">
                        <div className="h-1.5 rounded-full bg-cyan-600" style={{ width: `${Math.max(2, (item.count / max) * 100)}%` }} />
                      </div>
                    </td>
                    <td className="text-right">
                      <Link to={`/jobs?governorate=${encodeURIComponent(item.governorate)}`} className="text-xs font-semibold text-brand-700 hover:underline">Jobs</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {selected && (
        <SectionCard title={`Recent advertisements in ${selected}`} subtitle="Newest active advertisements">
          {jobs.isLoading ? (
            <LoadingBlock compact />
          ) : jobs.isError ? (
            <ErrorBlock compact message={(jobs.error as Error)?.message || 'Unable to load jobs'} onRetry={() => jobs.refetch()} />
          ) : !jobs.data || jobs.data.items.length === 0 ? (
            <EmptyBlock title="No advertisements here yet" message="Try another governorate or remove the selection." />
          ) : (
            <div className="divide-y divide-ink-100">
              {jobs.data.items.map((job) => (
                <Link key={job.id} to={`/jobs/${job.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 hover:bg-ink-50/60">
                  <div>
                    <p className="text-sm font-medium text-ink-950">{job.originalTitle}</p>
                    <p className="text-xs text-ink-500">{job.companyName} · {humanize(job.occupationId)} · {formatDate(job.publishedAt)}</p>
                  </div>
                  <span className="text-xs font-semibold text-brand-700">View →</span>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-4">
            <Link to={`/jobs?governorate=${encodeURIComponent(selected)}`} className="text-xs font-semibold text-brand-700 hover:underline">
              See all advertisements in {selected} →
            </Link>
          </div>
        </SectionCard>
      )}
    </div>
  );
};
