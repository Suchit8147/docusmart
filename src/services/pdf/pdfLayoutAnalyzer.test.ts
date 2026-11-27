import { describe, expect, it } from 'vitest';
import {
  analyzePageLayout,
  resolveFontMeta,
  type RawPdfTextItem,
} from './pdfLayoutAnalyzer';

describe('resolveFontMeta', () => {
  it('detects bold, italic, and font families from PDF font metadata', () => {
    expect(resolveFontMeta('F1', { F1: { fontFamily: 'Times-BoldItalic' } })).toEqual({
      fontFamily: 'Times New Roman',
      isBold: true,
      isItalic: true,
    });
    expect(resolveFontMeta('Courier-Oblique', undefined)).toEqual({
      fontFamily: 'Courier New',
      isBold: false,
      isItalic: true,
    });
    expect(resolveFontMeta('Helvetica-Bold', undefined)).toEqual({
      fontFamily: 'Arial',
      isBold: true,
      isItalic: false,
    });
  });
});

describe('analyzePageLayout', () => {
  it('preserves headings, inline bold/italic runs, and merges wrapped paragraph lines', () => {
    const items: RawPdfTextItem[] = [
      { str: 'Annual Report', transform: [22, 0, 0, 22, 72, 760], width: 150, fontName: 'F_BOLD' },
      { str: 'This is the first line with ', transform: [12, 0, 0, 12, 72, 720], width: 180, fontName: 'F_REG' },
      { str: 'bold', transform: [12, 0, 0, 12, 254, 720], width: 28, fontName: 'F_BOLD' },
      { str: ' text.', transform: [12, 0, 0, 12, 284, 720], width: 32, fontName: 'F_REG' },
      { str: 'And this wraps cleanly onto the second line.', transform: [12, 0, 0, 12, 72, 704], width: 240, fontName: 'F_REG' },
    ];
    const styles = {
      F_BOLD: { fontFamily: 'Helvetica-Bold' },
      F_REG: { fontFamily: 'Helvetica' },
    };

    const page = analyzePageLayout(items, 1, 595, 842, styles);
    expect(page.blocks).toHaveLength(2);
    expect(page.blocks[0].kind).toBe('heading');
    expect(page.blocks[1].kind).toBe('paragraph');

    if (page.blocks[1].kind === 'paragraph') {
      const joined = page.blocks[1].spans.map((s) => s.text).join('');
      expect(joined).toContain('bold');
      expect(joined).toContain('second line');
      expect(page.blocks[1].spans.some((s) => s.isBold)).toBe(true);
    }
  });

  it('detects centered and right-aligned paragraphs', () => {
    const items: RawPdfTextItem[] = [
      { str: 'Centered Title', transform: [12, 0, 0, 12, 250, 740], width: 95 },
      { str: 'Right Date', transform: [12, 0, 0, 12, 460, 700], width: 80 },
      { str: 'Left body line spanning normal width here.', transform: [12, 0, 0, 12, 55, 660], width: 300 },
    ];

    const page = analyzePageLayout(items, 1, 595, 842);
    expect(page.blocks[0]).toMatchObject({ kind: 'paragraph', alignment: 'center' });
    expect(page.blocks[1]).toMatchObject({ kind: 'paragraph', alignment: 'right' });
    expect(page.blocks[2]).toMatchObject({ kind: 'paragraph', alignment: 'left' });
  });

  it('detects and reconstructs tabular rows into a table block', () => {
    const items: RawPdfTextItem[] = [
      { str: 'Item', transform: [11, 0, 0, 11, 60, 700], width: 30 },
      { str: 'Qty', transform: [11, 0, 0, 11, 240, 700], width: 25 },
      { str: 'Price', transform: [11, 0, 0, 11, 400, 700], width: 35 },
      { str: 'Widget A', transform: [11, 0, 0, 11, 60, 680], width: 55 },
      { str: '2', transform: [11, 0, 0, 11, 240, 680], width: 10 },
      { str: '$20', transform: [11, 0, 0, 11, 400, 680], width: 25 },
    ];

    const page = analyzePageLayout(items, 1, 595, 842);
    expect(page.blocks).toHaveLength(1);
    expect(page.blocks[0].kind).toBe('table');
    if (page.blocks[0].kind === 'table') {
      expect(page.blocks[0].rows).toHaveLength(2);
      expect(page.blocks[0].rows[0]).toHaveLength(3);
    }
  });
});
