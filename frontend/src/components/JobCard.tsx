import { ArrowUpRight, Building2, CalendarDays, MapPin, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Job } from '../types/api';
import { formatDate, formatJobSalary, humanize } from '../utils/format';
import { excerpt } from '../utils/params';
import { Badge } from './Badge';

export const JobCard = ({ job }: { job: Job }) => (
  <article className="card p-5 transition hover:border-brand-300">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/jobs/${job.id}`} className="text-base font-semibold text-ink-950 hover:text-brand-700">
            {job.originalTitle}
          </Link>
          {job.isSynthetic && <Badge tone="amber">Synthetic demo</Badge>}
          {job.needsReview && <Badge tone="red">Needs review</Badge>}
          {job.status === 'duplicate' && <Badge tone="slate">Duplicate</Badge>}
          {job.status === 'expired' && <Badge tone="slate">Expired</Badge>}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5" aria-hidden />
            {job.companyName}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {job.city ? `${job.city}, ` : ''}
            {job.governorate}
            {job.isRemote ? ' · Remote' : ''}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            {formatDate(job.publishedAt)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Wallet className="h-3.5 w-3.5" aria-hidden />
            {formatJobSalary(job)}
          </span>
        </div>
      </div>
      <Link
        to={`/jobs/${job.id}`}
        className="btn-ghost shrink-0 p-1.5"
        aria-label={`Open ${job.originalTitle}`}
      >
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>

    {job.descriptionPreview && <p className="mt-3 text-sm leading-relaxed text-ink-600">{excerpt(job.descriptionPreview, 220)}</p>}

    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <Badge tone="brand">{job.occupationLabel || humanize(job.occupationId)}</Badge>
      <Badge tone="blue">{humanize(job.experienceLevel)}</Badge>
      <Badge tone="violet">{humanize(job.contractType)}</Badge>
      {(job.skillNames?.length ? job.skillNames : job.skills.map((skill) => humanize(skill))).slice(0, 6).map((skill) => (
        <span key={skill} className="chip bg-ink-100 text-ink-600">
          {skill}
        </span>
      ))}
      {Math.max(job.skillNames?.length || 0, job.skills.length) > 6 && (
        <span className="text-xs text-ink-400">+{Math.max(job.skillNames?.length || 0, job.skills.length) - 6}</span>
      )}
      <span className="ml-auto text-[11px] uppercase tracking-wide text-ink-400">{job.source}</span>
    </div>
  </article>
);
