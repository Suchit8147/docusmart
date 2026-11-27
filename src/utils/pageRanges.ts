export interface PageRangeParseResult {
  pages: number[];
  error?: string;
}

/**
 * Parses a 1-based page range expression such as "1-3, 5, 7-9"
 * against a known total page count, preserving user order while deduplicating.
 */
export function parsePageRanges(input: string, totalPages: number): PageRangeParseResult {
  if (totalPages < 1) {
    return { pages: [], error: 'The PDF must contain at least 1 page.' };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return { pages: [], error: 'Enter at least one page number or range (e.g. 1-3, 5).' };
  }

  const tokens = trimmed.split(',').map((t) => t.trim());
  const seen = new Set<number>();
  const pages: number[] = [];

  for (const token of tokens) {
    if (!token) {
      return { pages: [], error: 'Remove extra commas in your page range.' };
    }

    if (token.includes('-')) {
      const parts = token.split('-').map((p) => p.trim());
      if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
        return {
          pages: [],
          error: `Invalid range "${token}". Use format like 1-3.`,
        };
      }

      const start = Number(parts[0]);
      const end = Number(parts[1]);

      if (start < 1 || end > totalPages) {
        return {
          pages: [],
          error: `Range "${token}" is out of bounds (document has ${totalPages} page${totalPages === 1 ? '' : 's'}).`,
        };
      }

      if (start > end) {
        return {
          pages: [],
          error: `Range "${token}" has a start page greater than the end page.`,
        };
      }

      for (let p = start; p <= end; p++) {
        if (!seen.has(p)) {
          seen.add(p);
          pages.push(p);
        }
      }
    } else {
      if (!/^\d+$/.test(token)) {
        return {
          pages: [],
          error: `Invalid page number "${token}". Enter positive numbers separated by commas.`,
        };
      }

      const page = Number(token);
      if (page < 1 || page > totalPages) {
        return {
          pages: [],
          error: `Page ${page} is out of bounds (document has ${totalPages} page${totalPages === 1 ? '' : 's'}).`,
        };
      }

      if (!seen.has(page)) {
        seen.add(page);
        pages.push(page);
      }
    }
  }

  return { pages };
}
