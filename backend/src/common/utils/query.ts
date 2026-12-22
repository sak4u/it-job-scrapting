import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

export interface JobFilterInput {
  q?: string;
  source?: string;
  governorate?: string;
  occupationId?: string;
  experienceLevel?: string;
  contractType?: string;
  company?: string;
  companyId?: string;
  skill?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  isSynthetic?: string | boolean;
  includeSynthetic?: string | boolean;
  needsReview?: string | boolean;
  salaryMin?: number | string;
  salaryMax?: number | string;
  city?: string;
  isRemote?: string | boolean;
}

export const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const toBool = (value: unknown): boolean | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).toLowerCase();
  if (['true', '1', 'yes'].includes(normalized)) return true;
  if (['false', '0', 'no'].includes(normalized)) return false;
  return undefined;
};

export const parseStartDate = (value?: string): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestException(`Invalid dateFrom: ${value}`);
  }
  return date;
};

export const parseEndDate = (value?: string): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestException(`Invalid dateTo: ${value}`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
};

export const parseDateRange = (input: JobFilterInput): { $gte?: Date; $lte?: Date } | undefined => {
  const $gte = parseStartDate(input.dateFrom);
  const $lte = parseEndDate(input.dateTo);
  if ($gte && $lte && $gte > $lte) {
    throw new BadRequestException('dateFrom must be before dateTo');
  }
  if (!$gte && !$lte) return undefined;
  return { ...($gte ? { $gte } : {}), ...($lte ? { $lte } : {}) };
};

export const objectIdOrNull = (value?: string): Types.ObjectId | null =>
  value && Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;

export const buildJobFilter = (
  input: JobFilterInput,
  options: { defaultStatus?: string | null } = {},
): Record<string, any> => {
  const filter: Record<string, any> = {};

  const status = input.status ?? options.defaultStatus ?? 'active';
  if (status && status !== 'all') filter.status = status;

  if (input.source) filter.source = input.source;
  if (input.governorate) filter.governorate = input.governorate;
  if (input.occupationId) filter.occupationId = input.occupationId;
  if (input.experienceLevel) filter.experienceLevel = input.experienceLevel;
  if (input.contractType) filter.contractType = input.contractType;
  if (input.city) filter.city = new RegExp(`^${escapeRegex(input.city)}`, 'i');
  if (input.companyId) filter.companyKey = input.companyId;
  if (input.company) filter.companyName = new RegExp(escapeRegex(input.company), 'i');
  if (input.skill) filter.skills = input.skill;

  const isSynthetic = toBool(input.isSynthetic);
  if (isSynthetic !== undefined) filter.isSynthetic = isSynthetic;
  const includeSynthetic = toBool(input.includeSynthetic);
  if (includeSynthetic === false) filter.isSynthetic = false;

  const needsReview = toBool(input.needsReview);
  if (needsReview !== undefined) filter.needsReview = needsReview;

  const isRemote = toBool(input.isRemote);
  if (isRemote !== undefined) filter.isRemote = isRemote;

  if (input.salaryMin !== undefined && input.salaryMin !== '') {
    const min = Number(input.salaryMin);
    if (Number.isNaN(min)) throw new BadRequestException('salaryMin must be a number');
    filter.salaryMax = { ...(filter.salaryMax || {}), $gte: min };
  }
  if (input.salaryMax !== undefined && input.salaryMax !== '') {
    const max = Number(input.salaryMax);
    if (Number.isNaN(max)) throw new BadRequestException('salaryMax must be a number');
    filter.salaryMin = { ...(filter.salaryMin || {}), $lte: max };
  }

  const dateRange = parseDateRange(input);
  if (dateRange) filter.publishedAt = dateRange;

  if (input.q && input.q.trim()) {
    const pattern = new RegExp(escapeRegex(input.q.trim()), 'i');
    filter.$or = [
      { originalTitle: pattern },
      { normalizedTitle: pattern },
      { companyName: pattern },
      { description: pattern },
    ];
  }
  return filter;
};

export const PERIOD_FORMAT: Record<string, string> = {
  month: '%Y-%m',
  week: '%G-W%V',
};

export const normalizeDate = (value: unknown): Date | null => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
};
