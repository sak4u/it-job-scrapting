import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '../components/Badge';
import { ChartTooltip } from '../components/charts';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { SectionCard } from '../components/SectionCard';
import { useSkills } from '../hooks/useApi';
import { formatNumber, formatPercent } from '../utils/format';

export const SkillsPage = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [technicalOnly, setTechnicalOnly] = useState(true);
  const { data, isLoading, isError, error, refetch } = useSkills({ limit: 300, technical: technicalOnly ? 'true' : 'false', includeZero: 'false' });

  const filtered = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    return data.items.filter((skill) => {
      const matchesQuery = !needle || skill.name.toLowerCase().includes(needle) || skill.aliases.some((alias) => alias.toLowerCase().includes(needle));
      return matchesQuery && (!category || skill.category === category);
    });
  }, [data, query, category]);

  if (isLoading) return <LoadingBlock label="Loading skill demand…" />;
  if (isError) return <ErrorBlock message={(error as Error)?.message || 'Unable to load skills'} onRetry={() => refetch()} />;
  if (!data) return <EmptyBlock />;

  const chartData = [...filtered].sort((a, b) => b.count - a.count).slice(0, 15);
  const totalDemand = data.items.reduce((sum, skill) => sum + skill.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Skills</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Skills analytics</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Skill demand is extracted from advertisement text with a canonical taxonomy (FR/EN/AR aliases). Percentages
          represent the share of active advertisements mentioning a skill at least once.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Catalog skills</p>
          <p className="mt-2 text-3xl font-semibold text-ink-950">{data.catalogTotal}</p>
          <p className="mt-1 text-xs text-ink-500">{data.total} with demand · {data.categories.length} categories</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Skill mentions</p>
          <p className="mt-2 text-3xl font-semibold text-ink-950">{formatNumber(totalDemand)}</p>
          <p className="mt-1 text-xs text-ink-500">Across all advertisements in this view</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Most demanded</p>
          <p className="mt-2 text-3xl font-semibold text-ink-950">{filtered[0]?.name || '—'}</p>
          <p className="mt-1 text-xs text-ink-500">{filtered[0] ? `${formatNumber(filtered[0].count)} advertisements` : 'No skill data'}</p>
        </div>
      </div>

      <SectionCard title="Top skills" subtitle="Most frequently requested skills">
        {chartData.length === 0 ? (
          <EmptyBlock title="No skills match" />
        ) : (
          <div className="h-[430px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 28, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke="#eef2f6" />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f7fa' }} />
                <Bar isAnimationActive={false} dataKey="count" name="Advertisements" fill="#2563eb" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Skill demand table"
        subtitle={`${filtered.length} of ${data.total} catalog skills`}
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative">
              <span className="sr-only">Search skills</span>
              <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink-400" aria-hidden />
              <input className="input w-full pl-8 sm:w-52" placeholder="Search skills…" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <select className="input sm:w-44" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter skill category">
              <option value="">All categories</option>
              {data.categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-600">
              <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={technicalOnly} onChange={(event) => setTechnicalOnly(event.target.checked)} />
              Technical only
            </label>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr><th>Skill</th><th>Category</th><th className="text-right">Advertisements</th><th className="text-right">Share</th><th>Aliases</th><th /></tr>
            </thead>
            <tbody>
              {filtered.map((skill) => (
                <tr key={skill.slug}>
                  <td className="font-medium text-ink-950">
                    {skill.name}
                    {!skill.technical && <Badge tone="slate">Soft skill</Badge>}
                  </td>
                  <td className="text-ink-600">{skill.category}</td>
                  <td className="text-right font-semibold">{formatNumber(skill.count)}</td>
                  <td className="text-right text-ink-500">{formatPercent(skill.percentage)}</td>
                  <td className="max-w-[260px] text-xs text-ink-500">{skill.aliases.slice(0, 3).join(', ')}{skill.aliases.length > 3 ? '…' : ''}</td>
                  <td className="text-right"><Link to={`/jobs?skill=${encodeURIComponent(skill.slug)}`} className="text-xs font-semibold text-brand-700 hover:underline">Jobs</Link></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={6}><EmptyBlock title="No skills match" message="Clear the search or category filter." /></td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
