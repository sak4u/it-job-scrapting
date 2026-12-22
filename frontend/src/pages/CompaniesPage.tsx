import { Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '../components/Badge';
import { ChartTooltip } from '../components/charts';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { Pagination } from '../components/Pagination';
import { SectionCard } from '../components/SectionCard';
import { useCompanies, useOverview } from '../hooks/useApi';
import { useDebounce } from '../hooks/useDebounce';
import { formatNumber, formatPercent, humanize } from '../utils/format';

export const CompaniesPage = () => {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 350);
  const [page, setPage] = useState(1);
  const [minJobs, setMinJobs] = useState('1');
  const [sort, setSort] = useState('jobCount');
  const [includeConfidential, setIncludeConfidential] = useState(false);

  const table = useCompanies({ q: debouncedQuery || undefined, page, limit: 20, minJobs, sort, includeConfidential: includeConfidential ? 'true' : undefined });
  const top = useCompanies({ limit: 10, sort: 'jobCount' });
  const overview = useOverview();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Employers</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Company analytics</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Which employers publish the most IT advertisements? Confidential employers are excluded by default. Counts
          reflect active advertisements, not headcount.
        </p>
      </div>

      <SectionCard title="Most active companies" subtitle="By active advertisement count">
        {top.isLoading ? (
          <LoadingBlock compact />
        ) : top.isError ? (
          <ErrorBlock compact message={(top.error as Error)?.message || 'Unable to load companies'} onRetry={() => top.refetch()} />
        ) : (top.data?.items.length ?? 0) === 0 ? (
          <EmptyBlock title="No company data" />
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top.data?.items || []} layout="vertical" margin={{ left: 8, right: 28, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke="#eef2f6" />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f7fa' }} />
                <Bar isAnimationActive={false} dataKey="jobCount" name="Active advertisements" fill="#7c3aed" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recruiting companies"
        subtitle="Search and compare employer activity"
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative">
              <span className="sr-only">Search companies</span>
              <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink-400" aria-hidden />
              <input className="input w-full pl-8 sm:w-52" placeholder="Search company…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
            </label>
            <select className="input sm:w-36" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} aria-label="Sort companies">
              <option value="jobCount">Most ads</option>
              <option value="name">Name A–Z</option>
              <option value="latest">Most recent</option>
            </select>
            <select className="input sm:w-32" value={minJobs} onChange={(event) => { setMinJobs(event.target.value); setPage(1); }} aria-label="Minimum active ads">
              <option value="1">1+ ads</option>
              <option value="2">2+ ads</option>
              <option value="3">3+ ads</option>
              <option value="5">5+ ads</option>
            </select>
            <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-600">
              <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={includeConfidential} onChange={(event) => { setIncludeConfidential(event.target.checked); setPage(1); }} />
              Confidential
            </label>
          </div>
        }
      >
        {table.isLoading ? (
          <LoadingBlock compact />
        ) : table.isError ? (
          <ErrorBlock compact message={(table.error as Error)?.message || 'Unable to load companies'} onRetry={() => table.refetch()} />
        ) : !table.data || table.data.items.length === 0 ? (
          <EmptyBlock title="No companies match" message="Try a different search or minimum advertisement count." />
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr><th>Company</th><th className="text-right">Active ads</th><th>Share</th><th>Governorates</th><th>Occupations</th><th /></tr>
                </thead>
                <tbody>
                  {table.data.items.map((company) => (
                    <tr key={company.key}>
                      <td>
                        <span className="font-medium text-ink-950">{company.name}</span>
                        {company.isConfidential && <Badge tone="amber">Confidential</Badge>}
                        <p className="mt-0.5 text-[11px] text-ink-400">{company.slug}</p>
                      </td>
                      <td className="text-right font-semibold">{formatNumber(company.jobCount)}</td>
                      <td className="text-right text-ink-500">{formatPercent(company.jobCount / Math.max(1, overview.data?.activeAdvertisements || 1))}</td>
                      <td className="max-w-[220px] text-xs text-ink-500">{company.governorates.slice(0, 3).join(', ') || '—'}</td>
                      <td className="max-w-[240px] text-xs text-ink-500">{company.occupations.slice(0, 3).map((item) => humanize(item)).join(', ') || '—'}</td>
                      <td className="text-right"><Link to={`/jobs?company=${encodeURIComponent(company.name)}`} className="text-xs font-semibold text-brand-700 hover:underline">Jobs</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={table.data.page} totalPages={table.data.totalPages} total={table.data.total} onChange={setPage} />
          </div>
        )}
      </SectionCard>
    </div>
  );
};
