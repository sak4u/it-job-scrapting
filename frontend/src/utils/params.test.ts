import { describe, expect, it } from 'vitest';
import { buildParams, excerpt, parsePositiveInt } from './params';

describe('query parameter helpers', () => {
  it('drops empty values and stringifies primitives', () => {
    expect(buildParams({ q: 'react', page: 2, remote: true, empty: '', missing: undefined })).toEqual({
      q: 'react',
      page: '2',
      remote: 'true',
    });
  });

  it('parses positive integers with fallbacks', () => {
    expect(parsePositiveInt('3', 1)).toBe(3);
    expect(parsePositiveInt('-2', 1)).toBe(1);
    expect(parsePositiveInt(null, 20)).toBe(20);
  });

  it('truncates excerpts cleanly', () => {
    expect(excerpt('hello   world', 100)).toBe('hello world');
    expect(excerpt('abcdefghij', 5)).toHaveLength(5);
  });
});
