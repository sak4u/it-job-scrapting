import {
  Briefcase,
  Building2,
  CalendarClock,
  Layers,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartTooltip } from '../components/charts';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { JobCard } from '../components/JobCard';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { TunisiaMap } from '../components/TunisiaMap';
import { useDashboard } from '../hooks/useApi';
import { formatNumber, formatPercent, formatPeriod } from '../utils/format';

export const DashboardPage = () => {
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const navigate = useNavigate();

  if (isLoading) return <LoadingBlock label="Building market overview…" />;
  if (isError) return <ErrorBlock message={(error as Error)?.message || 'Unable to load dashboard'} onRetry={() => refetch()} />;
  if (!data) return <EmptyBlock title="No market data yet" message="Run an ingestion or import a dataset to populate the dashboard." />;

  const { overview } = data;
  const trendData = data.trends.series.map((point) => ({ ...point, label: formatPeriod(point.period) }));
  const topSkillMax = Math.max(1, ...data.topSkills.map((skill) => skill.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Market overview</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Tunisian IT job market at a glance</h2>
          <p className="mt-1 max-w-3xl text-sm text-ink-500">
            Demand indicators computed from {formatNumber(overview.totalAdvertisements)} deduplicated job
            advertisements. Every figure comes from the live API — nothing is hard-coded.
          </p>
        </div>
        <Link to="/jobs" className="btn-primary">
          Browse advertisements
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active advertisements"
          value={formatNumber(overview.activeAdvertisements)}
          hint={`${formatNumber(overview.totalCollected)} collected · ${formatNumber(overview.duplicateAdvertisements)} duplicates`}
          icon={Briefcase}
        />
        <StatCard
          label="Recruiting companies"
          value={formatNumber(overview.recruitingCompanies)}
          hint="Confidential employers excluded"
          icon={Building2}
          tone="blue"
        />
        <StatCard
          label="Identified occupations"
          value={formatNumber(overview.identifiedOccupations)}
          hint={`${formatNumber(overview.needsReview)} ads need review`}
          icon={Layers}
          tone="violet"
        />
        <StatCard
          label="Distinct skills"
          value={formatNumber(overview.distinctSkills)}
          hint={`Salary disclosed in ${formatPercent(overview.salaryCoverage)} of ads`}
          icon={Wrench}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard
          title="Top occupations"
          subtitle="Active advertisements by normalised occupation"
          className="xl:col-span-2"
          action={<Link to="/occupations" className="text-xs font-semibold text-brand-700 hover:underline">View all</Link>}
        >
          {data.topOccupations.length === 0 ? (
            <EmptyBlock />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topOccupations.slice(0, 8)} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                  <CartesianGrid horizontal={false} stroke="#eef2f6" />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={170}
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f7fa' }} />
                  <Bar isAnimationActive={false} dataKey="count" name="Advertisements" fill="#05966b" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Top technical skills" subtitle="Share of active advertisements" action={<Link to="/skills" className="text-xs font-semibold text-brand-700 hover:underline">View all</Link>}>
          <div className="space-y-3">
            {data.topSkills.slice(0, 8).map((skill, index) => (
              <div key={skill.skillId}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-ink-800">
                    <span className="mr-2 text-xs text-ink-400">{index + 1}</span>
                    {skill.name}
                  </span>
                  <span className="shrink-0 text-xs text-ink-500">
                    {formatNumber(skill.count)} · {formatPercent(skill.percentage)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-ink-100">
                  <div
                    className="h-1.5 rounded-full bg-brand-500"
                    style={{ width: `${Math.max(3, (skill.count / topSkillMax) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {data.topSkills.length === 0 && <EmptyBlock title="No skill data" />}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <SectionCard
          title="Demand by governorate"
          subtitle="Click a governorate to explore local advertisements"
          className="xl:col-span-3"
        >
          <TunisiaMap
            data={data.byGovernorate}
            onSelect={(governorate) => navigate(`/locations?governorate=${encodeURIComponent(governorate)}`)}
          />
        </SectionCard>

        <SectionCard
          title="Collection trend"
          subtitle="Monthly active advertisements"
          className="xl:col-span-2"
          action={<Link to="/trends" className="text-xs font-semibold text-brand-700 hover:underline">Detailed trends</Link>}
        >
          {trendData.length === 0 ? (
            <EmptyBlock title="No dated advertisements" />
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ left: -12, right: 8, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="jobsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b883" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#10b883" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area isAnimationActive={false} type="monotone" dataKey="jobs" name="Advertisements" stroke="#05966b" strokeWidth={2} fill="url(#jobsArea)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard title="Latest advertisements" subtitle="Most recently collected active ads" className="xl:col-span-2">
          <div className="space-y-3">
            {data.latestJobs.slice(0, 4).map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
            {data.latestJobs.length === 0 && <EmptyBlock title="No advertisements collected" />}
          </div>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard title="Data quality" subtitle="Interpretation guardrails">
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-500">Salary coverage</dt>
                <dd className="font-semibold text-ink-900">
                  {formatPercent(overview.salaryCoverage)} <span className="text-xs font-normal text-ink-400">({formatNumber(overview.salaryDataCount)} ads)</span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-ink-500">
                  <ShieldAlert className="h-4 w-4" aria-hidden /> Needs manual review
                </dt>
                <dd className="font-semibold text-ink-900">{formatNumber(overview.needsReview)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-500">Expired advertisements</dt>
                <dd className="font-semibold text-ink-900">{formatNumber(overview.expiredAdvertisements)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-ink-500">
                  <CalendarClock className="h-4 w-4" aria-hidden /> Latest collection
                </dt>
                <dd className="text-xs font-medium text-ink-800">{overview.latestCollectedAt ? new Date(overview.latestCollectedAt).toLocaleDateString('en-GB') : '—'}</dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-ink-100 pt-3 text-xs leading-relaxed text-ink-500">{overview.definition}</p>
          </SectionCard>

          <SectionCard title="Most active companies" subtitle="Active advertisements">
            <ol className="space-y-2 text-sm">
              {data.topCompanies.slice(0, 5).map((company, index) => (
                <li key={company.companyId} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-ink-700">
                    <span className="mr-2 text-xs text-ink-400">{index + 1}</span>
                    {company.name}
                  </span>
                  <span className="shrink-0 font-semibold text-ink-900">{formatNumber(company.count)}</span>
                </li>
              ))}
              {data.topCompanies.length === 0 && <li className="text-sm text-ink-500">No company data yet.</li>}
            </ol>
            <Link to="/companies" className="mt-4 inline-block text-xs font-semibold text-brand-700 hover:underline">
              Explore company analytics →
            </Link>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};
