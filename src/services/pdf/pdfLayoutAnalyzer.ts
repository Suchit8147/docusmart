export interface RawPdfTextItem {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  fontName?: string;
}

export interface PdfFontStyleInfo {
  fontFamily?: string;
}

export interface PositionedSpan {
  text: string;
  x: number;
  yTop: number; // Top-down Y coordinate in PDF points
  width: number;
  fontSize: number;
  fontFamily: string;
  isBold: boolean;
  isItalic: boolean;
}

export type TextAlignment = 'left' | 'center' | 'right';

export interface AnalyzedCell {
  xStart: number;
  xEnd: number;
  spans: PositionedSpan[];
}

export interface AnalyzedLine {
  yTop: number;
  xStart: number;
  xEnd: number;
  fontSize: number;
  alignment: TextAlignment;
  cells: AnalyzedCell[];
  spans: PositionedSpan[];
}

export type PageBlock =
  | {
      kind: 'heading';
      level: 1 | 2 | 3;
      alignment: TextAlignment;
      spans: PositionedSpan[];
      spaceBeforePt: number;
      spaceAfterPt: number;
    }
  | {
      kind: 'paragraph';
      alignment: TextAlignment;
      spans: PositionedSpan[];
      spaceBeforePt: number;
      spaceAfterPt: number;
      lineSpacingPt: number;
    }
  | {
      kind: 'table';
      borderless: boolean;
      columnWidthsPt: number[];
      rows: AnalyzedCell[][];
    };

export interface AnalyzedPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  marginTopPt: number;
  marginBottomPt: number;
  marginLeftPt: number;
  marginRightPt: number;
  blocks: PageBlock[];
  medianFontSize: number;
}

export function resolveFontMeta(
  fontName: string | undefined,
  styles: Record<string, PdfFontStyleInfo> | undefined
): { fontFamily: string; isBold: boolean; isItalic: boolean } {
  const styleFamily = fontName && styles?.[fontName]?.fontFamily ? styles[fontName].fontFamily! : '';
  const combined = `${fontName ?? ''} ${styleFamily}`.trim();

  const isBold = /bold|black|heavy|semibold|demi|medi/i.test(combined);
  const isItalic = /italic|oblique|slant/i.test(combined);

  let fontFamily = 'Calibri';
  if (/times|serif|georgia|garamond/i.test(combined)) {
    fontFamily = 'Times New Roman';
  } else if (/courier|mono|consolas/i.test(combined)) {
    fontFamily = 'Courier New';
  } else if (/arial|helvetica|sans/i.test(combined)) {
    fontFamily = 'Arial';
  }

  return { fontFamily, isBold, isItalic };
}

export function extractPositionedSpans(
  items: RawPdfTextItem[],
  pageHeightPt: number,
  styles?: Record<string, PdfFontStyleInfo>
): PositionedSpan[] {
  const spans: PositionedSpan[] = [];

  for (const item of items) {
    const raw = item.str ?? '';
    if (!raw.trim()) continue;

    const transform = item.transform ?? [12, 0, 0, 12, 72, pageHeightPt - 72];
    const fontSize = Math.max(6, Math.abs(transform[0]) || Math.abs(transform[3]) || item.height || 12);
    const x = transform[4] ?? 0;
    const yBottom = transform[5] ?? 0;
    const yTop = Math.max(0, pageHeightPt - yBottom - fontSize);
    const width = Math.max(item.width ?? raw.length * fontSize * 0.48, 2);

    const { fontFamily, isBold, isItalic } = resolveFontMeta(item.fontName, styles);

    spans.push({
      text: raw,
      x,
      yTop,
      width,
      fontSize,
      fontFamily,
      isBold,
      isItalic,
    });
  }

  return spans;
}

function splitLineIntoCells(sortedSpans: PositionedSpan[]): AnalyzedCell[] {
  if (sortedSpans.length === 0) return [];

  const cells: AnalyzedCell[] = [];
  let currentSpans: PositionedSpan[] = [sortedSpans[0]];
  let cellEnd = sortedSpans[0].x + sortedSpans[0].width;

  for (let i = 1; i < sortedSpans.length; i++) {
    const span = sortedSpans[i];
    const gap = span.x - cellEnd;
    const columnGapThreshold = Math.max(18, span.fontSize * 1.6);

    if (gap > columnGapThreshold) {
      cells.push({
        xStart: currentSpans[0].x,
        xEnd: cellEnd,
        spans: currentSpans,
      });
      currentSpans = [span];
    } else {
      currentSpans.push(span);
    }
    cellEnd = Math.max(cellEnd, span.x + span.width);
  }

  cells.push({
    xStart: currentSpans[0].x,
    xEnd: cellEnd,
    spans: currentSpans,
  });

  return cells;
}

function detectAlignment(
  xStart: number,
  xEnd: number,
  marginLeft: number,
  marginRight: number,
  pageWidth: number
): TextAlignment {
  const lineCenter = (xStart + xEnd) / 2;
  const pageCenter = pageWidth / 2;
  const contentWidth = pageWidth - marginLeft - marginRight;
  const lineWidth = xEnd - xStart;

  if (lineWidth < contentWidth * 0.85) {
    if (Math.abs(lineCenter - pageCenter) <= 18 && xStart > marginLeft + 20) {
      return 'center';
    }
    if (Math.abs(xEnd - (pageWidth - marginRight)) <= 16 && xStart > pageWidth * 0.45) {
      return 'right';
    }
  }
  return 'left';
}

export function analyzePageLayout(
  items: RawPdfTextItem[],
  pageNumber: number,
  widthPt: number,
  heightPt: number,
  styles?: Record<string, PdfFontStyleInfo>
): AnalyzedPage {
  const spans = extractPositionedSpans(items, heightPt, styles);

  if (spans.length === 0) {
    return {
      pageNumber,
      widthPt,
      heightPt,
      marginTopPt: 54,
      marginBottomPt: 54,
      marginLeftPt: 54,
      marginRightPt: 54,
      blocks: [],
      medianFontSize: 12,
    };
  }

  // Estimate page margins from content bounding box (clamped to standard bounds)
  const minX = Math.min(...spans.map((s) => s.x));
  const maxX = Math.max(...spans.map((s) => s.x + s.width));
  const minY = Math.min(...spans.map((s) => s.yTop));
  const maxY = Math.max(...spans.map((s) => s.yTop + s.fontSize));

  const clampMargin = (val: number) => Math.round(Math.min(96, Math.max(36, val)));
  const marginLeftPt = clampMargin(minX);
  const marginRightPt = clampMargin(widthPt - maxX);
  const marginTopPt = clampMargin(minY);
  const marginBottomPt = clampMargin(heightPt - maxY);

  // Median font size for heading detection
  const sizes = spans.map((s) => s.fontSize).sort((a, b) => a - b);
  const medianFontSize = sizes[Math.floor(sizes.length / 2)] ?? 12;

  // Group spans into visual horizontal lines sorted top-to-bottom
  const sortedByY = [...spans].sort((a, b) => a.yTop - b.yTop || a.x - b.x);
  const rawLineBuckets: PositionedSpan[][] = [];

  for (const span of sortedByY) {
    const lastBucket = rawLineBuckets[rawLineBuckets.length - 1];
    if (lastBucket) {
      const avgY = lastBucket.reduce((sum, s) => sum + s.yTop, 0) / lastBucket.length;
      const tolerance = Math.max(3.5, span.fontSize * 0.35);
      if (Math.abs(span.yTop - avgY) <= tolerance) {
        lastBucket.push(span);
        continue;
      }
    }
    rawLineBuckets.push([span]);
  }

  const lines: AnalyzedLine[] = rawLineBuckets.map((bucket) => {
    const ordered = [...bucket].sort((a, b) => a.x - b.x);
    const yTop = ordered.reduce((sum, s) => sum + s.yTop, 0) / ordered.length;
    const xStart = ordered[0].x;
    const xEnd = Math.max(...ordered.map((s) => s.x + s.width));
    const fontSize = Math.max(...ordered.map((s) => s.fontSize));
    const cells = splitLineIntoCells(ordered);
    const alignment =
      cells.length === 1
        ? detectAlignment(xStart, xEnd, marginLeftPt, marginRightPt, widthPt)
        : 'left';

    return { yTop, xStart, xEnd, fontSize, alignment, cells, spans: ordered };
  });

  // Reconstruct blocks: tables (2+ aligned cells across >=2 rows) & paragraphs/headings
  const blocks: PageBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Check if consecutive lines form a multi-cell table or 2-column layout
    if (line.cells.length >= 2) {
      let j = i + 1;
      while (j < lines.length && lines[j].cells.length >= 2) {
        const yGap = lines[j].yTop - lines[j - 1].yTop;
        if (yGap > Math.max(32, line.fontSize * 2.8)) break;
        j++;
      }

      if (j - i >= 2) {
        const tableLines = lines.slice(i, j);
        const maxCols = Math.max(...tableLines.map((l) => l.cells.length));
        const rows: AnalyzedCell[][] = tableLines.map((l) => {
          const padded = [...l.cells];
          while (padded.length < maxCols) {
            padded.push({ xStart: l.xEnd, xEnd: l.xEnd, spans: [] });
          }
          return padded;
        });

        const contentWidth = Math.max(100, widthPt - marginLeftPt - marginRightPt);
        const colWidth = Math.round(contentWidth / maxCols);
        const columnWidthsPt = Array.from({ length: maxCols }, () => colWidth);

        blocks.push({
          kind: 'table',
          borderless: maxCols === 2 && tableLines.every((l) => l.cells[0].xEnd < widthPt * 0.48),
          columnWidthsPt,
          rows,
        });
        i = j;
        continue;
      }
    }

    const lineText = line.spans.map((s) => s.text).join(' ').trim();
    const allBold = line.spans.every((s) => s.isBold);

    const headingLevel: 1 | 2 | 3 | null =
      lineText.length <= 120 && line.fontSize >= medianFontSize * 1.5
        ? 1
        : lineText.length <= 120 && line.fontSize >= medianFontSize * 1.22
          ? 2
          : lineText.length <= 90 && line.fontSize >= medianFontSize * 1.08 && allBold
            ? 3
            : null;

    if (headingLevel !== null) {
      blocks.push({
        kind: 'heading',
        level: headingLevel,
        alignment: line.alignment,
        spans: line.spans,
        spaceBeforePt: 8,
        spaceAfterPt: 4,
      });
      i++;
      continue;
    }

    // Merge consecutive body lines into one paragraph when alignment & left edge match
    const paraSpans: PositionedSpan[] = [...line.spans];
    let lastLine = line;
    let k = i + 1;

    while (k < lines.length) {
      const next = lines[k];
      if (next.cells.length >= 2) break;
      const nextText = next.spans.map((s) => s.text).join(' ').trim();
      if (nextText.length <= 120 && next.fontSize >= medianFontSize * 1.22) break;

      const yGap = next.yTop - lastLine.yTop;
      const sameAlign = next.alignment === line.alignment;
      const similarX = Math.abs(next.xStart - line.xStart) <= 14;
      const normalLineStep = yGap > 0 && yGap <= Math.max(18, lastLine.fontSize * 1.65);

      if (sameAlign && similarX && normalLineStep) {
        paraSpans.push({
          text: ' ',
          x: lastLine.xEnd,
          yTop: next.yTop,
          width: 3,
          fontSize: next.fontSize,
          fontFamily: next.spans[0]?.fontFamily ?? 'Calibri',
          isBold: false,
          isItalic: false,
        });
        paraSpans.push(...next.spans);
        lastLine = next;
        k++;
      } else {
        break;
      }
    }

    const prevLine = i > 0 ? lines[i - 1] : null;
    const spaceBeforePt = prevLine
      ? Math.min(24, Math.max(0, Math.round(line.yTop - prevLine.yTop - line.fontSize)))
      : 0;

    blocks.push({
      kind: 'paragraph',
      alignment: line.alignment,
      spans: paraSpans,
      spaceBeforePt,
      spaceAfterPt: 6,
      lineSpacingPt: Math.round(line.fontSize * 1.25),
    });

    i = k;
  }

  return {
    pageNumber,
    widthPt,
    heightPt,
    marginTopPt,
    marginBottomPt,
    marginLeftPt,
    marginRightPt,
    blocks,
    medianFontSize,
  };
}
