import { AlertTriangle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from '../components/charts';
import { Badge } from '../components/Badge';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { SectionCard } from '../components/SectionCard';
import { useOccupations } from '../hooks/useApi';
import { formatNumber, formatPercent } from '../utils/format';

export const OccupationsPage = () => {
  const { data, isLoading, isError, error, refetch } = useOccupations();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const filtered = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    return data.items.filter((occupation) => {
      const matchesQuery = !needle || occupation.name.toLowerCase().includes(needle) || occupation.aliases.some((alias) => alias.includes(needle));
      const matchesCategory = !category || occupation.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [data, query, category]);

  if (isLoading) return <LoadingBlock label="Loading occupation taxonomy…" />;
  if (isError) return <ErrorBlock message={(error as Error)?.message || 'Unable to load occupations'} onRetry={() => refetch()} />;
  if (!data) return <EmptyBlock />;

  const chartData = [...filtered].sort((a, b) => b.count - a.count).slice(0, 12);
  const identified = data.items.reduce((sum, occupation) => sum + occupation.count, 0);
  const total = identified + data.unclassified.count;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Taxonomy</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Occupation analytics</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Job titles are normalised with a transparent FR/EN/AR taxonomy. Only classifications above the automatic
          threshold are counted as identified; ambiguous titles are flagged for review instead of being forced.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Taxonomy occupations</p>
          <p className="mt-2 text-3xl font-semibold text-ink-950">{data.items.length}</p>
          <p className="mt-1 text-xs text-ink-500">Across {data.categories.length} categories</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Identified advertisements</p>
          <p className="mt-2 text-3xl font-semibold text-ink-950">{formatNumber(identified)}</p>
          <p className="mt-1 text-xs text-ink-500">{formatPercent(total ? identified / total : 0)} of classified ads</p>
        </div>
        <div className="card border-amber-200 bg-amber-50 p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Needs review
          </p>
          <p className="mt-2 text-3xl font-semibold text-amber-900">{formatNumber(data.unclassified.count)}</p>
          <p className="mt-1 text-xs text-amber-700">{formatPercent(data.unclassified.percentage)} of active ads are unclassified</p>
        </div>
      </div>

      <SectionCard title="Demand by occupation" subtitle="Top occupations in the current filtered taxonomy">
        {chartData.length === 0 ? (
          <EmptyBlock title="No occupations match" />
        ) : (
          <div className="h-[420px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 28, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke="#eef2f6" />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f7fa' }} />
                <Bar isAnimationActive={false} dataKey="count" name="Advertisements" fill="#05966b" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Occupation taxonomy"
        subtitle={`${filtered.length} of ${data.items.length} occupations`}
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Search occupations</span>
              <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink-400" aria-hidden />
              <input className="input w-full pl-8 sm:w-56" placeholder="Search occupations…" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <select className="input sm:w-44" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter category">
              <option value="">All categories</option>
              {data.categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Occupation</th>
                <th>Category</th>
                <th className="text-right">Active ads</th>
                <th className="text-right">Share</th>
                <th>Aliases</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((occupation) => (
                <tr key={occupation.slug}>
                  <td className="font-medium text-ink-950">{occupation.name}</td>
                  <td><Badge tone="slate">{occupation.category}</Badge></td>
                  <td className="text-right font-semibold">{formatNumber(occupation.count)}</td>
                  <td className="text-right text-ink-500">{formatPercent(occupation.percentage)}</td>
                  <td className="max-w-[260px] text-xs text-ink-500">{occupation.aliases.slice(0, 4).join(', ')}{occupation.aliases.length > 4 ? '…' : ''}</td>
                  <td className="text-right"><Link to={`/jobs?occupationId=${encodeURIComponent(occupation.slug)}`} className="text-xs font-semibold text-brand-700 hover:underline">Jobs</Link></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6}><EmptyBlock title="No occupations match" message="Clear the search or category filter." /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
