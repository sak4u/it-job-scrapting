import { describe, expect, it } from 'vitest';
import { formatJobSalary, formatNumber, formatPercent, formatPeriod, humanize, normalizeText } from './format';

describe('format utilities', () => {
  it('formats numbers and percentages safely', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
    expect(formatNumber(undefined)).toBe('—');
    expect(formatPercent(0.1234)).toBe('12.3%');
    expect(formatPercent(undefined)).toBe('—');
  });

  it('formats periods without timezone drift', () => {
    expect(formatPeriod('2026-01')).toContain('2026');
    expect(formatPeriod('2026-W03')).toBe('2026-W03');
  });

  it('formats explicit salaries and never invents missing values', () => {
    expect(formatJobSalary({ salaryMin: 1200, salaryMax: 1800, currency: 'TND', salaryPeriod: 'month', salarySourceText: null })).toBe('1,200 – 1,800 TND/month');
    expect(formatJobSalary({ salaryMin: null, salaryMax: null, currency: null, salaryPeriod: null, salarySourceText: null })).toBe('Not disclosed');
  });

  it('humanizes taxonomy labels and normalises accents', () => {
    expect(humanize('full_time')).toBe('Full Time');
    expect(humanize('ai-engineer')).toBe('AI Engineer');
    expect(normalizeText('Médenine')).toBe('medenine');
  });
});
