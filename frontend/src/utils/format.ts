import type { Job } from '../types/api';

const numberFormatter = new Intl.NumberFormat('en-US');

export const formatNumber = (value: number | null | undefined): string =>
  value === null || value === undefined || Number.isNaN(value) ? '—' : numberFormatter.format(value);

export const formatPercent = (value: number | null | undefined, digits = 1): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${(value * 100).toFixed(digits)}%`;
};

export const formatDate = (value?: string | null): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatDateTime = (value?: string | null): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ACRONYMS: Record<string, string> = {
  ai: 'AI',
  api: 'API',
  aws: 'AWS',
  cdi: 'CDI',
  cdd: 'CDD',
  css: 'CSS',
  devops: 'DevOps',
  etl: 'ETL',
  html: 'HTML',
  ios: 'iOS',
  it: 'IT',
  mongodb: 'MongoDB',
  nodejs: 'Node.js',
  php: 'PHP',
  postgresql: 'PostgreSQL',
  powerbi: 'Power BI',
  qa: 'QA',
  rest: 'REST',
  sql: 'SQL',
  ui: 'UI',
  ux: 'UX',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
};

export const humanize = (value?: string | null): string => {
  if (!value) return 'Unspecified';
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w+/g, (word) => ACRONYMS[word.toLowerCase()] || word.charAt(0).toUpperCase() + word.slice(1));
};

export const formatPeriod = (period: string): string => {
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [year, month] = period.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-GB', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
  return period;
};

export const formatSalaryValue = (value: number): string =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);

export const formatJobSalary = (
  job: Pick<Job, 'salaryMin' | 'salaryMax' | 'currency' | 'salaryPeriod' | 'salarySourceText'>,
): string => {
  if (job.salaryMin === null || job.salaryMin === undefined) return 'Not disclosed';
  const currency = job.currency || 'TND';
  const period = job.salaryPeriod === 'year' ? '/year' : job.salaryPeriod === 'month' ? '/month' : '';
  if (job.salaryMax !== null && job.salaryMax !== undefined && job.salaryMax !== job.salaryMin) {
    return `${formatSalaryValue(job.salaryMin)} – ${formatSalaryValue(job.salaryMax)} ${currency}${period}`;
  }
  return `${formatSalaryValue(job.salaryMin)} ${currency}${period}`;
};

export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const governorateMatches = (a: string, b: string): boolean => normalizeText(a) === normalizeText(b);
