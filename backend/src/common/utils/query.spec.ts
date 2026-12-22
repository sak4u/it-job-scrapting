import { BadRequestException } from '@nestjs/common';
import {
  buildJobFilter,
  escapeRegex,
  parseDateRange,
  parseEndDate,
  parseStartDate,
  toBool,
} from './query';

describe('query utilities', () => {
  it('parses booleans from strings and booleans', () => {
    expect(toBool('true')).toBe(true);
    expect(toBool('1')).toBe(true);
    expect(toBool('false')).toBe(false);
    expect(toBool('0')).toBe(false);
    expect(toBool('maybe')).toBeUndefined();
    expect(toBool(undefined)).toBeUndefined();
  });

  it('parses start and inclusive end dates', () => {
    expect(parseStartDate('2026-12-01')?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(parseEndDate('2026-12-01')?.toISOString()).toBe('2026-12-01T23:59:59.999Z');
    expect(parseStartDate(undefined)).toBeUndefined();
    expect(() => parseStartDate('not-a-date')).toThrow(BadRequestException);
  });

  it('rejects inverted date ranges', () => {
    expect(() => parseDateRange({ dateFrom: '2026-12-10', dateTo: '2026-12-01' })).toThrow(BadRequestException);
    const range = parseDateRange({ dateFrom: '2026-12-01', dateTo: '2026-12-10' });
    expect(range?.$gte).toBeInstanceOf(Date);
    expect(range?.$lte).toBeInstanceOf(Date);
  });

  it('builds a default active filter', () => {
    expect(buildJobFilter({}, { defaultStatus: 'active' })).toEqual({ status: 'active' });
    expect(buildJobFilter({ status: 'all' })).toEqual({});
  });

  it('applies taxonomy, skill and boolean filters', () => {
    const filter = buildJobFilter({
      occupationId: 'data-analyst',
      governorate: 'Tunis',
      skill: 'python',
      includeSynthetic: 'false',
      needsReview: 'true',
      status: 'active',
    });
    expect(filter).toMatchObject({
      status: 'active',
      occupationId: 'data-analyst',
      governorate: 'Tunis',
      skills: 'python',
      isSynthetic: false,
      needsReview: true,
    });
  });

  it('escapes regex metacharacters in free-text search', () => {
    expect(escapeRegex('C++ (Node.js)')).toBe('C\\+\\+ \\(Node\\.js\\)');
    const filter = buildJobFilter({ q: 'C++' });
    expect(filter.$or).toBeDefined();
    expect(filter.$or?.[0].originalTitle.test('Développeur C++')).toBe(true);
    expect(filter.$or?.[0].originalTitle.test('Développeur C#')).toBe(false);
  });

  it('converts salary boundaries into overlapping range filters', () => {
    const filter = buildJobFilter({ salaryMin: '1000', salaryMax: '2000' });
    expect(filter.salaryMax).toEqual({ $gte: 1000 });
    expect(filter.salaryMin).toEqual({ $lte: 2000 });
  });
});
