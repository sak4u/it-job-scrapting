import { LineChart as LineChartIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartTooltip } from '../components/charts';
import { Badge } from '../components/Badge';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { SectionCard } from '../components/SectionCard';
import { useSalaryStats, useSnapshots, useTrends } from '../hooks/useApi';
import { CHART_COLORS } from '../utils/constants';
import { formatDateTime, formatNumber, formatPercent, formatPeriod } from '../utils/format';

export const TrendsPage = () => {
  const [granularity, setGranularity] = useState<'month' | 'week'>('month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [includeSkills, setIncludeSkills] = useState(true);

  const filters = { granularity, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined };
  const trends = useTrends({ ...filters, includeSkills: includeSkills ? 'true' : undefined });
  const salary = useSalaryStats({ dateFrom: dateFrom || undefined, dateTo: dateTo || undefined });
  const snapshots = useSnapshots(12);

  const chartData = useMemo(
    () => (trends.data?.series || []).map((point) => ({ ...point, label: formatPeriod(point.period) })),
    [trends.data],
  );

  const skillChartData = useMemo(() => {
    if (!trends.data?.skills?.length) return [];
    const top = trends.data.skills.slice(0, 3);
    const map = new Map<string, Record<string, string | number>>();
    for (const point of trends.data.series) {
      map.set(point.period, { period: point.period, label: formatPeriod(point.period) });
    }
    for (const skill of top) {
      for (const value of skill.values) {
        const entry = map.get(value.period) || { period: value.period, label: formatPeriod(value.period) };
        entry[skill.name] = value.count;
        map.set(value.period, entry);
      }
    }
    return Array.from(map.values()).sort((a, b) => String(a.period).localeCompare(String(b.period)));
  }, [trends.data]);

  const skillNames = trends.data?.skills?.slice(0, 3).map((skill) => skill.name) || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Market intelligence</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Trends & salaries</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Monthly and weekly demand from publication dates. Weeks use ISO week numbering. Empty periods are shown as
          zero only inside the selected range; missing salary data is never treated as zero.
        </p>
      </div>

      <div className="card flex flex-wrap items-end gap-3 p-4 sm:p-5">
        <label className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          Granularity
          <select className="input mt-1" value={granularity} onChange={(event) => setGranularity(event.target.value as 'month' | 'week')}>
            <option value="month">Monthly</option>
            <option value="week">Weekly (ISO)</option>
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          From
          <input type="date" className="input mt-1" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          To
          <input type="date" className="input mt-1" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </label>
        <label className="inline-flex items-center gap-1.5 pb-2 text-xs text-ink-600">
          <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={includeSkills} onChange={(event) => setIncludeSkills(event.target.checked)} />
          Include top-skill trends
        </label>
        {(dateFrom || dateTo) && (
          <button type="button" className="btn-ghost pb-2 text-xs" onClick={() => { setDateFrom(''); setDateTo(''); }}>Clear dates</button>
        )}
      </div>

      <SectionCard
        title="Advertisement demand over time"
        subtitle={`${granularity === 'month' ? 'Monthly' : 'Weekly'} active advertisements`}
        action={<Badge tone="brand"><LineChartIcon className="h-3 w-3" /> {formatNumber(trends.data?.series.reduce((sum, point) => sum + point.jobs, 0) || 0)} ads in range</Badge>}
      >
        {trends.isLoading ? <LoadingBlock compact /> : trends.isError ? (
          <ErrorBlock compact message={(trends.error as Error)?.message || 'Unable to load trends'} onRetry={() => trends.refetch()} />
        ) : chartData.length === 0 ? (
          <EmptyBlock title="No dated advertisements in this range" />
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ left: -12, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendJobs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b883" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b883" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#eef2f6" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={<ChartTooltip />} />
                <Area isAnimationActive={false} type="monotone" dataKey="jobs" name="Advertisements" stroke="#05966b" strokeWidth={2} fill="url(#trendJobs)" />
                <Line isAnimationActive={false} type="monotone" dataKey="companies" name="Companies" stroke="#2563eb" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      {includeSkills && (
        <SectionCard title="Top-skill demand" subtitle="Three most demanded technical skills in the selected range">
          {skillChartData.length === 0 ? (
            <EmptyBlock title="No skill trend data" />
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={skillChartData} margin={{ left: -12, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {skillNames.map((name, index) => (
                    <Line isAnimationActive={false} key={name} type="monotone" dataKey={name} stroke={CHART_COLORS[index % CHART_COLORS.length]} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      )}

      <SectionCard title="Salary statistics" subtitle="Explicit salary data only — undisclosed salaries are excluded">
        {salary.isLoading ? <LoadingBlock compact /> : salary.isError ? (
          <ErrorBlock compact message={(salary.error as Error)?.message || 'Unable to load salaries'} onRetry={() => salary.refetch()} />
        ) : !salary.data || salary.data.currencies.length === 0 ? (
          <EmptyBlock title="No salary data" message="Salary statistics appear only when advertisements publish an explicit salary." />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-600">
              <span><span className="font-semibold text-ink-950">{formatNumber(salary.data.advertisementsWithSalary)}</span> advertisements with salary</span>
              <span className="text-ink-300">|</span>
              <span>Coverage <span className="font-semibold text-ink-950">{formatPercent(salary.data.coverage)}</span> of active ads</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {salary.data.currencies.map((currency) => (
                <div key={currency.currency} className="rounded-lg border border-ink-100 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink-950">{currency.currency}</p>
                    <Badge tone={currency.reliable ? 'brand' : 'amber'}>{currency.reliable ? 'Reliable sample' : 'Small sample'}</Badge>
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-ink-950">
                    {formatNumber(Math.round(currency.median))} <span className="text-xs font-normal text-ink-500">median / month</span>
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div><dt className="text-ink-500">Average</dt><dd className="font-medium text-ink-900">{formatNumber(Math.round(currency.average))}</dd></div>
                    <div><dt className="text-ink-500">Range</dt><dd className="font-medium text-ink-900">{formatNumber(currency.min)} – {formatNumber(currency.max)}</dd></div>
                    <div><dt className="text-ink-500">Advertisements</dt><dd className="font-medium text-ink-900">{formatNumber(currency.advertisements)}</dd></div>
                    <div><dt className="text-ink-500">Values</dt><dd className="font-medium text-ink-900">{formatNumber(currency.valueCount)}</dd></div>
                  </dl>
                </div>
              ))}
            </div>
            <p className="text-xs text-ink-500">{salary.data.note}</p>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Snapshot history" subtitle="Recorded market state after ingestion runs">
        {snapshots.isLoading ? <LoadingBlock compact /> : snapshots.isError ? (
          <ErrorBlock compact message={(snapshots.error as Error)?.message || 'Unable to load snapshots'} onRetry={() => snapshots.refetch()} />
        ) : !snapshots.data?.length ? (
          <EmptyBlock title="No snapshots recorded" message="Snapshots are captured after successful ingestion runs." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Captured</th><th className="text-right">Collected</th><th className="text-right">Active</th><th className="text-right">Companies</th><th className="text-right">Occupations</th><th className="text-right">Skills</th><th>Source</th></tr></thead>
              <tbody>
                {snapshots.data.map((snapshot) => (
                  <tr key={snapshot._id || snapshot.id || snapshot.capturedAt}>
                    <td className="whitespace-nowrap">{formatDateTime(snapshot.capturedAt)}</td>
                    <td className="text-right">{formatNumber(snapshot.totalAdvertisements ?? 0)}</td>
                    <td className="text-right font-medium">{formatNumber(snapshot.activeAdvertisements ?? 0)}</td>
                    <td className="text-right">{formatNumber(snapshot.recruitingCompanies ?? 0)}</td>
                    <td className="text-right">{formatNumber(snapshot.identifiedOccupations ?? 0)}</td>
                    <td className="text-right">{formatNumber(snapshot.distinctSkills ?? 0)}</td>
                    <td className="text-xs text-ink-500">{snapshot.source || 'all'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
};
