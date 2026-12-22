import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/States';
import { JobCard } from '../components/JobCard';
import { Pagination } from '../components/Pagination';
import { useDebounce } from '../hooks/useDebounce';
import { useJobs, useOccupations, useSkills, useSources } from '../hooks/useApi';
import { CONTRACT_TYPES, EXPERIENCE_LEVELS, EXTRA_LOCATIONS, GOVERNORATES } from '../utils/constants';

const LOCATIONS = [...GOVERNORATES, ...EXTRA_LOCATIONS];

export const JobsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [qInput, setQInput] = useState(searchParams.get('q') || '');
  const debouncedQ = useDebounce(qInput, 400);
  const occupations = useOccupations();
  const skills = useSkills({ limit: 200, technical: 'false', includeZero: 'false' });
  const sources = useSources();

  const update = (patch: Record<string, string | undefined>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const current = searchParams.get('q') || '';
    if (debouncedQ !== current) {
      const next = new URLSearchParams(searchParams);
      if (debouncedQ) next.set('q', debouncedQ);
      else next.delete('q');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
    // Intentionally only react to the debounced query; URL is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || undefined,
      governorate: searchParams.get('governorate') || undefined,
      occupationId: searchParams.get('occupationId') || undefined,
      company: searchParams.get('company') || undefined,
      skill: searchParams.get('skill') || undefined,
      experienceLevel: searchParams.get('experienceLevel') || undefined,
      contractType: searchParams.get('contractType') || undefined,
      source: searchParams.get('source') || undefined,
      status: searchParams.get('status') || 'active',
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
      includeSynthetic: searchParams.get('includeSynthetic') === 'false' ? 'false' : undefined,
      isRemote: searchParams.get('isRemote') === 'true' ? 'true' : undefined,
      needsReview: searchParams.get('needsReview') === 'true' ? 'true' : undefined,
      sort: searchParams.get('sort') || 'publishedAt',
      order: searchParams.get('order') || 'desc',
      page,
      limit: 10,
    }),
    [searchParams, page],
  );

  const jobs = useJobs(filters);
  const activeFilterCount = Array.from(searchParams.keys()).filter((key) => !['page', 'sort', 'order'].includes(key)).length;
  const status = searchParams.get('status') || 'active';
  const company = searchParams.get('company');

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Explore</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-950">Job advertisements</h2>
        <p className="mt-1 text-sm text-ink-500">
          Search deduplicated advertisements from authorised sources. Filters map directly to the API; counts are
          advertisements, not unique vacancies.
        </p>
      </div>

      {company && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
          <span>Filtering advertisements at <span className="font-semibold">{company}</span></span>
          <button type="button" className="font-semibold hover:underline" onClick={() => update({ company: undefined })}>Remove</button>
        </div>
      )}

      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search advertisements</span>
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-400" aria-hidden />
              <input
                type="search"
                className="input pl-9"
                placeholder="Search title, company, description…"
                value={qInput}
                onChange={(event) => setQInput(event.target.value)}
              />
            </label>
            <select className="input sm:w-56" value={searchParams.get('sort') || 'publishedAt'} onChange={(event) => {
              const value = event.target.value;
              const [sort, order] = value.split(':');
              update({ sort, order });
            }} aria-label="Sort results">
              <option value="publishedAt:desc">Newest published</option>
              <option value="publishedAt:asc">Oldest published</option>
              <option value="collectedAt:desc">Recently collected</option>
              <option value="salaryMin:desc">Highest salary</option>
              <option value="companyName:asc">Company A–Z</option>
              <option value="originalTitle:asc">Title A–Z</option>
            </select>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <select className="input" value={searchParams.get('governorate') || ''} onChange={(event) => update({ governorate: event.target.value || undefined })} aria-label="Governorate">
              <option value="">All governorates</option>
              {LOCATIONS.map((location) => <option key={location} value={location}>{location}</option>)}
            </select>
            <select className="input" value={searchParams.get('occupationId') || ''} onChange={(event) => update({ occupationId: event.target.value || undefined })} aria-label="Occupation">
              <option value="">All occupations</option>
              {occupations.data?.items.map((occupation) => (
                <option key={occupation.slug} value={occupation.slug}>{occupation.name}</option>
              ))}
            </select>
            <select className="input" value={searchParams.get('skill') || ''} onChange={(event) => update({ skill: event.target.value || undefined })} aria-label="Skill">
              <option value="">All skills</option>
              {skills.data?.items.map((skill) => <option key={skill.slug} value={skill.slug}>{skill.name}</option>)}
            </select>
            <select className="input" value={searchParams.get('experienceLevel') || ''} onChange={(event) => update({ experienceLevel: event.target.value || undefined })} aria-label="Experience level">
              <option value="">Any experience</option>
              {EXPERIENCE_LEVELS.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
            </select>
            <select className="input" value={searchParams.get('contractType') || ''} onChange={(event) => update({ contractType: event.target.value || undefined })} aria-label="Contract type">
              <option value="">Any contract</option>
              {CONTRACT_TYPES.map((contract) => <option key={contract.value} value={contract.value}>{contract.label}</option>)}
            </select>
            <select className="input" value={searchParams.get('source') || ''} onChange={(event) => update({ source: event.target.value || undefined })} aria-label="Source">
              <option value="">All sources</option>
              {sources.data?.filter((source) => source.type !== 'unavailable').map((source) => (
                <option key={source.id} value={source.id}>{source.name}</option>
              ))}
            </select>
            <select className="input" value={status} onChange={(event) => update({ status: event.target.value === 'active' ? undefined : event.target.value })} aria-label="Status">
              <option value="active">Active advertisements</option>
              <option value="expired">Expired</option>
              <option value="duplicate">Duplicates</option>
              <option value="all">All statuses</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-ink-500">
                From
                <input type="date" className="input mt-0.5 px-2 py-1.5" value={searchParams.get('dateFrom') || ''} onChange={(event) => update({ dateFrom: event.target.value || undefined })} />
              </label>
              <label className="text-[11px] text-ink-500">
                To
                <input type="date" className="input mt-0.5 px-2 py-1.5" value={searchParams.get('dateTo') || ''} onChange={(event) => update({ dateTo: event.target.value || undefined })} />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink-100 pt-3 text-xs text-ink-600">
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={searchParams.get('includeSynthetic') !== 'false'} onChange={(event) => update({ includeSynthetic: event.target.checked ? undefined : 'false' })} />
              Include synthetic demo ads
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={searchParams.get('isRemote') === 'true'} onChange={(event) => update({ isRemote: event.target.checked ? 'true' : undefined })} />
              Remote only
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" className="rounded border-ink-300 text-brand-600" checked={searchParams.get('needsReview') === 'true'} onChange={(event) => update({ needsReview: event.target.checked ? 'true' : undefined })} />
              Needs review
            </label>
            <span className="inline-flex items-center gap-1 text-ink-400">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden /> {activeFilterCount} filter{activeFilterCount === 1 ? '' : 's'}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                onClick={() => {
                  setQInput('');
                  setSearchParams(new URLSearchParams(), { replace: true });
                }}
              >
                <X className="h-3.5 w-3.5" aria-hidden /> Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {jobs.isLoading && <LoadingBlock label="Searching advertisements…" />}
      {jobs.isError && <ErrorBlock message={(jobs.error as Error)?.message || 'Unable to load advertisements'} onRetry={() => jobs.refetch()} />}
      {!jobs.isLoading && !jobs.isError && jobs.data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-600">
              <span className="font-semibold text-ink-950">{jobs.data.total.toLocaleString('en-US')}</span> advertisements found
            </p>
          </div>
          {jobs.data.items.length === 0 ? (
            <div className="card">
              <EmptyBlock
                title="No advertisements match these filters"
                message="Try widening the date range, clearing a filter, or importing a dataset from Settings."
              />
            </div>
          ) : (
            <div className={`space-y-3 transition-opacity ${jobs.isFetching ? 'opacity-60' : ''}`}>
              {jobs.data.items.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
          )}
          <Pagination page={jobs.data.page} totalPages={jobs.data.totalPages} total={jobs.data.total} onChange={(next) => update({ page: String(next) }, false)} />
        </div>
      )}
    </div>
  );
};
