import { describe, expect, it } from 'vitest';
import { parsePageRanges } from './pageRanges';

describe('parsePageRanges', () => {
  it('parses single pages and ranges while deduplicating', () => {
    const res = parsePageRanges('1-3, 5, 7-9, 2', 10);
    expect(res.error).toBeUndefined();
    expect(res.pages).toEqual([1, 2, 3, 5, 7, 8, 9]);
  });

  it('rejects out-of-bounds pages and ranges', () => {
    expect(parsePageRanges('0, 2', 5).error).toContain('out of bounds');
    expect(parsePageRanges('1-6', 5).error).toContain('out of bounds');
  });

  it('rejects reversed ranges and invalid tokens', () => {
    expect(parsePageRanges('5-2', 10).error).toContain('greater than');
    expect(parsePageRanges('1, abc', 10).error).toContain('Invalid page number');
    expect(parsePageRanges('1--3', 10).error).toContain('Invalid range');
  });

  it('rejects empty input', () => {
    expect(parsePageRanges('   ', 5).error).toBeDefined();
  });
});
