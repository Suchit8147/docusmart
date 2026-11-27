import { describe, expect, it } from 'vitest';
import { TOOL_CATEGORIES, TOOLS } from './tools';

describe('TOOLS configuration', () => {
  it('contains all 15 required tool routes', () => {
    const expectedRoutes = [
      '/compress-pdf',
      '/merge-pdf',
      '/split-pdf',
      '/pdf-to-word',
      '/word-to-pdf',
      '/image-to-pdf',
      '/organize-pdf',
      '/rotate-pdf',
      '/protect-pdf',
      '/unlock-pdf',
      '/watermark-pdf',
      '/add-page-numbers',
      '/pdf-ocr',
      '/extract-pdf-pages',
      '/remove-pdf-pages',
      '/pdf-editor',
    ];

    const actualRoutes = TOOLS.map((t) => t.route);
    expect(TOOLS).toHaveLength(16);
    for (const route of expectedRoutes) {
      expect(actualRoutes).toContain(route);
    }
  });

  it('includes all required category filters', () => {
    expect(TOOL_CATEGORIES.map((c) => c.label)).toEqual([
      'All',
      'Organize',
      'Convert',
      'Compress',
      'Security',
      'Edit',
    ]);
  });
});
