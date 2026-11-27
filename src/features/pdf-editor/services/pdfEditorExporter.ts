import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import type {
  EditorDocumentSnapshot,
  EditorFontFamily,
  EditorTextAlign,
} from '../types';

export interface ExportEditorResult {
  bytes: Uint8Array;
  replacedCount: number;
  overflowWarnings: string[];
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 0.06, g: 0.09, b: 0.16 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = sanitizeWinAnsi(text);
  const paragraphs = safe.split(/\r?\n/);
  const allLines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      allLines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= Math.max(24, maxWidth)) {
        current = candidate;
      } else {
        allLines.push(current);
        current = words[i];
      }
    }
    allLines.push(current);
  }
  return allLines;
}

async function resolvePdfFont(
  doc: PDFDocument,
  cache: Map<string, PDFFont>,
  family: EditorFontFamily,
  isBold: boolean,
  isItalic: boolean
): Promise<PDFFont> {
  const key = `${family}-${isBold}-${isItalic}`;
  const cached = cache.get(key);
  if (cached) return cached;

  let stdFont = StandardFonts.Helvetica;
  if (family === 'Helvetica') {
    if (isBold && isItalic) stdFont = StandardFonts.HelveticaBoldOblique;
    else if (isBold) stdFont = StandardFonts.HelveticaBold;
    else if (isItalic) stdFont = StandardFonts.HelveticaOblique;
    else stdFont = StandardFonts.Helvetica;
  } else if (family === 'Times New Roman') {
    if (isBold && isItalic) stdFont = StandardFonts.TimesRomanBoldItalic;
    else if (isBold) stdFont = StandardFonts.TimesRomanBold;
    else if (isItalic) stdFont = StandardFonts.TimesRomanItalic;
    else stdFont = StandardFonts.TimesRoman;
  } else if (family === 'Courier New') {
    if (isBold && isItalic) stdFont = StandardFonts.CourierBoldOblique;
    else if (isBold) stdFont = StandardFonts.CourierBold;
    else if (isItalic) stdFont = StandardFonts.CourierOblique;
    else stdFont = StandardFonts.Courier;
  }

  const font = await doc.embedFont(stdFont);
  cache.set(key, font);
  return font;
}

function drawAlignedTextBlock(
  page: PDFPage,
  pageHeight: number,
  font: PDFFont,
  opts: {
    text: string;
    x: number;
    y: number;
    width: number;
    fontSize: number;
    colorHex: string;
    alignment: EditorTextAlign;
    isUnderline: boolean;
  }
): number {
  const lines = wrapTextLines(opts.text, font, opts.fontSize, opts.width);
  const { r, g, b } = hexToRgb(opts.colorHex);
  const lineStep = opts.fontSize * 1.25;

  lines.forEach((line, idx) => {
    if (!line) return;
    const lineWidth = font.widthOfTextAtSize(line, opts.fontSize);
    let drawX = opts.x;
    if (opts.alignment === 'center') {
      drawX = opts.x + Math.max(0, (opts.width - lineWidth) / 2);
    } else if (opts.alignment === 'right') {
      drawX = opts.x + Math.max(0, opts.width - lineWidth);
    }

    const topY = opts.y + idx * lineStep;
    const pdfY = Math.max(4, pageHeight - topY - opts.fontSize);

    page.drawText(line, {
      x: Math.max(0, drawX),
      y: pdfY,
      size: opts.fontSize,
      font,
      color: rgb(r, g, b),
    });

    if (opts.isUnderline) {
      page.drawLine({
        start: { x: Math.max(0, drawX), y: Math.max(2, pdfY - 2) },
        end: { x: Math.max(0, drawX + lineWidth), y: Math.max(2, pdfY - 2) },
        thickness: Math.max(0.75, opts.fontSize * 0.07),
        color: rgb(r, g, b),
      });
    }
  });

  return lines.length * lineStep;
}

export async function exportEditedPdf(
  file: File,
  snapshot: EditorDocumentSnapshot
): Promise<ExportEditorResult> {
  if (snapshot.pageOrder.length === 0) {
    throw new Error('Cannot export a PDF with 0 pages.');
  }

  const inputBytes = new Uint8Array(await file.arrayBuffer());
  const sourceDoc = await PDFDocument.load(inputBytes);
  const targetDoc = await PDFDocument.create();
  const fontCache = new Map<string, PDFFont>();

  const zeroBasedIndices = snapshot.pageOrder.map((p) => p - 1);
  const copiedPages = await targetDoc.copyPages(sourceDoc, zeroBasedIndices);

  let replacedCount = 0;
  const overflowWarnings: string[] = [];

  for (let idx = 0; idx < copiedPages.length; idx++) {
    const page = copiedPages[idx];
    targetDoc.addPage(page);
    const originalPageNum = snapshot.pageOrder[idx];
    const { height: pageHeight } = page.getSize();

    // 1. Replace edited existing text blocks:
    // Cover original visible text bounding box cleanly, then draw replacement text
    const editedBlocks = snapshot.textBlocks.filter(
      (b) => b.pageNumber === originalPageNum && b.edited
    );

    for (const block of editedBlocks) {
      replacedCount++;
      const pad = 2;
      const maskY = Math.max(0, pageHeight - (block.y + block.height + pad));
      page.drawRectangle({
        x: Math.max(0, block.x - pad),
        y: maskY,
        width: block.width + pad * 2,
        height: block.height + pad * 2,
        color: rgb(1, 1, 1),
      });

      if (block.text.trim()) {
        const font = await resolvePdfFont(
          targetDoc,
          fontCache,
          block.fontFamily,
          block.isBold,
          block.isItalic
        );
        const drawnHeight = drawAlignedTextBlock(page, pageHeight, font, {
          text: block.text,
          x: block.x,
          y: block.y,
          width: Math.max(block.width, 60),
          fontSize: block.fontSize,
          colorHex: block.colorHex,
          alignment: block.alignment,
          isUnderline: block.isUnderline,
        });

        if (drawnHeight > block.height * 1.45) {
          overflowWarnings.push(
            `Page ${originalPageNum}: Edited text "${block.text.slice(0, 24)}..." wrapped beyond its original height.`
          );
        }
      }
    }

    // 2. Render added overlay elements for this page
    const pageElements = snapshot.elements.filter((el) => el.pageNumber === originalPageNum);

    for (const el of pageElements) {
      if (el.kind === 'text') {
        if (!el.text.trim()) continue;
        const font = await resolvePdfFont(
          targetDoc,
          fontCache,
          el.fontFamily,
          el.isBold,
          el.isItalic
        );
        drawAlignedTextBlock(page, pageHeight, font, {
          text: el.text,
          x: el.x,
          y: el.y,
          width: el.width,
          fontSize: el.fontSize,
          colorHex: el.colorHex,
          alignment: el.alignment,
          isUnderline: el.isUnderline,
        });
      } else if (el.kind === 'image') {
        const imgBytes = new Uint8Array(await el.file.arrayBuffer());
        const lower = el.file.name.toLowerCase();
        const embedded =
          el.file.type === 'image/png' || lower.endsWith('.png')
            ? await targetDoc.embedPng(imgBytes)
            : await targetDoc.embedJpg(imgBytes);
        const pdfY = Math.max(0, pageHeight - el.y - el.height);
        page.drawImage(embedded, {
          x: Math.max(0, el.x),
          y: pdfY,
          width: Math.max(8, el.width),
          height: Math.max(8, el.height),
        });
      } else if (el.kind === 'freehand') {
        if (el.points.length < 2) continue;
        const { r, g, b } = hexToRgb(el.colorHex);
        for (let p = 1; p < el.points.length; p++) {
          const prevPt = el.points[p - 1];
          const currPt = el.points[p];
          page.drawLine({
            start: { x: prevPt.x, y: pageHeight - prevPt.y },
            end: { x: currPt.x, y: pageHeight - currPt.y },
            thickness: el.strokeWidth,
            color: rgb(r, g, b),
          });
        }
      } else {
        // Shape annotations
        const { r, g, b } = hexToRgb(el.colorHex);
        const pdfY = Math.max(0, pageHeight - el.y - el.height);

        if (el.kind === 'highlight') {
          page.drawRectangle({
            x: el.x,
            y: pdfY,
            width: Math.max(4, el.width),
            height: Math.max(4, el.height),
            color: rgb(r, g, b),
            opacity: el.opacity,
          });
        } else if (el.kind === 'whiteout') {
          page.drawRectangle({
            x: el.x,
            y: pdfY,
            width: Math.max(4, el.width),
            height: Math.max(4, el.height),
            color: rgb(1, 1, 1),
          });
        } else if (el.kind === 'rectangle') {
          page.drawRectangle({
            x: el.x,
            y: pdfY,
            width: Math.max(4, el.width),
            height: Math.max(4, el.height),
            borderColor: rgb(r, g, b),
            borderWidth: el.strokeWidth,
          });
        } else if (el.kind === 'circle') {
          const rx = Math.max(2, el.width / 2);
          const ry = Math.max(2, el.height / 2);
          page.drawEllipse({
            x: el.x + rx,
            y: pdfY + ry,
            xScale: rx,
            yScale: ry,
            borderColor: rgb(r, g, b),
            borderWidth: el.strokeWidth,
          });
        } else if (el.kind === 'line') {
          page.drawLine({
            start: { x: el.x, y: pageHeight - el.y },
            end: { x: el.x + el.width, y: pdfY },
            thickness: el.strokeWidth,
            color: rgb(r, g, b),
          });
        } else if (el.kind === 'underline') {
          page.drawLine({
            start: { x: el.x, y: pdfY },
            end: { x: el.x + el.width, y: pdfY },
            thickness: Math.max(1.5, el.strokeWidth),
            color: rgb(r, g, b),
          });
        } else if (el.kind === 'strikethrough') {
          const midY = pdfY + el.height / 2;
          page.drawLine({
            start: { x: el.x, y: midY },
            end: { x: el.x + el.width, y: midY },
            thickness: Math.max(1.5, el.strokeWidth),
            color: rgb(r, g, b),
          });
        }
      }
    }
  }

  const outBytes = await targetDoc.save();
  return {
    bytes: outBytes,
    replacedCount,
    overflowWarnings,
  };
}
