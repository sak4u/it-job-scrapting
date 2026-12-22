import { ArrowLeft, Building2, CalendarDays, ExternalLink, MapPin, Wallet } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { ErrorBlock, LoadingBlock } from '../components/States';
import { useJob } from '../hooks/useApi';
import { formatDate, formatDateTime, formatJobSalary, formatPercent, humanize } from '../utils/format';

export const JobDetailPage = () => {
  const { id } = useParams();
  const { data: job, isLoading, isError, error, refetch } = useJob(id);

  if (isLoading) return <LoadingBlock label="Loading advertisement…" />;
  if (isError || !job) {
    return (
      <div className="card">
        <ErrorBlock message={(error as Error)?.message || 'Advertisement not found'} onRetry={() => refetch()} />
        <div className="pb-6 text-center">
          <Link to="/jobs" className="btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to advertisements</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to advertisements
      </Link>

      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-ink-950">{job.originalTitle}</h2>
              {job.isSynthetic && <Badge tone="amber">Synthetic demo advertisement</Badge>}
              {job.needsReview && <Badge tone="red">Needs review</Badge>}
              <Badge tone={job.status === 'active' ? 'brand' : 'slate'}>{humanize(job.status)}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-600">
              <span className="inline-flex items-center gap-1.5"><Building2 className="h-4 w-4" aria-hidden /> {job.companyName}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden /> {job.city ? `${job.city}, ` : ''}{job.governorate}{job.isRemote ? ' · Remote' : ''}</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden /> {formatDate(job.publishedAt)}</span>
              <span className="inline-flex items-center gap-1.5"><Wallet className="h-4 w-4" aria-hidden /> {formatJobSalary(job)}</span>
            </div>
          </div>
          {job.url && (
            <a href={job.url} target="_blank" rel="noreferrer nofollow" className="btn-primary">
              View original source <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          )}
        </div>
        {job.isSynthetic && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This is clearly labelled synthetic data used to demonstrate the product. It does not represent a real
            vacancy or a real company.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-ink-950">Advertisement description</h3>
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">
              {job.description?.trim() || 'No description was provided by the source.'}
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-ink-950">Detected skills</h3>
            {job.skills.length === 0 ? (
              <p className="mt-2 text-sm text-ink-500">No skills were extracted from this advertisement.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {(job.skillMatches?.length ? job.skillMatches : job.skills.map((slug) => ({ slug, name: humanize(slug), category: undefined, technical: true }))).map((skill) => (
                  <Link key={skill.slug} to={`/jobs?skill=${encodeURIComponent(skill.slug)}`} className="chip bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200 hover:bg-brand-100">
                    {skill.name}
                    {skill.category && <span className="text-brand-600/70">· {skill.category}</span>}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {job.occupationCandidates && job.occupationCandidates.length > 0 && (
            <section className="card p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-ink-950">Occupation classification evidence</h3>
              <p className="mt-1 text-xs text-ink-500">Scores are produced by the deterministic taxonomy matcher.</p>
              <table className="table-base mt-3">
                <thead><tr><th>Occupation</th><th>Score</th><th>Matched phrase</th></tr></thead>
                <tbody>
                  {job.occupationCandidates.slice(0, 5).map((candidate) => (
                    <tr key={candidate.slug}>
                      <td>{candidate.name}</td>
                      <td>{candidate.score?.toFixed(1) ?? '—'}</td>
                      <td className="text-ink-500">{candidate.matchedAlias || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h3 className="text-sm font-semibold text-ink-950">Classification</h3>
            <dl className="mt-3 space-y-3 text-sm">
              <div><dt className="text-xs text-ink-500">Occupation</dt><dd className="font-medium text-ink-900">{job.occupationLabel || humanize(job.occupationId)}</dd></div>
              <div><dt className="text-xs text-ink-500">Category</dt><dd className="text-ink-800">{job.occupationCategory || '—'}</dd></div>
              <div><dt className="text-xs text-ink-500">Confidence</dt><dd className="text-ink-800">{formatPercent(job.occupationConfidence ?? 0)}</dd></div>
              <div><dt className="text-xs text-ink-500">Experience</dt><dd className="text-ink-800">{humanize(job.experienceLevel)}</dd></div>
              <div><dt className="text-xs text-ink-500">Contract</dt><dd className="text-ink-800">{humanize(job.contractType)}</dd></div>
              <div><dt className="text-xs text-ink-500">Work mode</dt><dd className="text-ink-800">{job.isRemote ? 'Remote' : humanize(job.workMode || 'unspecified')}</dd></div>
            </dl>
          </section>

          <section className="card p-5">
            <h3 className="text-sm font-semibold text-ink-950">Provenance</h3>
            <dl className="mt-3 space-y-3 text-sm">
              <div><dt className="text-xs text-ink-500">Source</dt><dd className="font-medium text-ink-900">{job.source}</dd></div>
              <div><dt className="text-xs text-ink-500">External ID</dt><dd className="break-all text-xs text-ink-700">{job.externalId}</dd></div>
              <div><dt className="text-xs text-ink-500">Published</dt><dd className="text-ink-800">{formatDate(job.publishedAt)}</dd></div>
              <div><dt className="text-xs text-ink-500">Expires</dt><dd className="text-ink-800">{formatDate(job.expiresAt)}</dd></div>
              <div><dt className="text-xs text-ink-500">Collected</dt><dd className="text-ink-800">{formatDateTime(job.collectedAt)}</dd></div>
              <div><dt className="text-xs text-ink-500">Taxonomy</dt><dd className="text-ink-800">{job.taxonomyVersion || '—'}</dd></div>
              {job.duplicateReason && <div><dt className="text-xs text-ink-500">Duplicate reason</dt><dd className="text-ink-800">{humanize(job.duplicateReason)}</dd></div>}
            </dl>
            {job.canonicalUrl && (
              <p className="mt-4 break-all border-t border-ink-100 pt-3 text-[11px] text-ink-400">{job.canonicalUrl}</p>
            )}
          </section>

          <section className="card p-5">
            <h3 className="text-sm font-semibold text-ink-950">Explore further</h3>
            <div className="mt-3 space-y-2 text-sm">
              <Link to={`/jobs?company=${encodeURIComponent(job.companyName)}`} className="block text-brand-700 hover:underline">All advertisements at {job.companyName}</Link>
              <Link to={`/jobs?occupationId=${encodeURIComponent(job.occupationId)}`} className="block text-brand-700 hover:underline">More {job.occupationLabel || 'similar'} roles</Link>
              <Link to={`/jobs?governorate=${encodeURIComponent(job.governorate)}`} className="block text-brand-700 hover:underline">Jobs in {job.governorate}</Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
