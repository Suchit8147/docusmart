import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import { PdfProcessingError } from './pdfClient';

export interface WordToPdfResult {
  bytes: Uint8Array;
  warnings: string[];
  pageCount: number;
}

type DocBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'listItem'; prefix: string; text: string }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'image'; mime: 'image/png' | 'image/jpeg'; bytes: Uint8Array };

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 50;
const CONTENT_WIDTH = A4_WIDTH - MARGIN * 2;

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

function dataUrlToBytes(src: string): { mime: 'image/png' | 'image/jpeg'; bytes: Uint8Array } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg));base64,(.+)$/i.exec(src);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mime: 'image/png' | 'image/jpeg' =
    rawMime === 'image/png' ? 'image/png' : 'image/jpeg';
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { mime, bytes };
}

function extractBlocksFromHtml(html: string): DocBlock[] {
  if (typeof DOMParser === 'undefined') {
    throw new PdfProcessingError('Word to PDF HTML parsing requires a browser DOM environment.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: DocBlock[] = [];

  const walk = (node: Element) => {
    const tag = node.tagName.toLowerCase();

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const text = (node.textContent ?? '').trim();
      if (text) {
        blocks.push({ kind: 'heading', level: Number(tag[1]), text });
      }
      return;
    }

    if (tag === 'p') {
      const imgs = node.querySelectorAll('img');
      imgs.forEach((img) => {
        const src = img.getAttribute('src') ?? '';
        const decoded = dataUrlToBytes(src);
        if (decoded) {
          blocks.push({ kind: 'image', mime: decoded.mime, bytes: decoded.bytes });
        }
      });
      const text = (node.textContent ?? '').trim();
      if (text) {
        blocks.push({ kind: 'paragraph', text });
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(node.children).filter(
        (c) => c.tagName.toLowerCase() === 'li'
      );
      items.forEach((li, idx) => {
        const text = (li.textContent ?? '').trim();
        if (text) {
          blocks.push({
            kind: 'listItem',
            prefix: tag === 'ol' ? `${idx + 1}.` : '-',
            text,
          });
        }
      });
      return;
    }

    if (tag === 'table') {
      const rows: string[][] = [];
      node.querySelectorAll('tr').forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll('th, td')).map((cell) =>
          (cell.textContent ?? '').replace(/\s+/g, ' ').trim()
        );
        if (cells.length > 0) rows.push(cells);
      });
      if (rows.length > 0) {
        blocks.push({ kind: 'table', rows });
      }
      return;
    }

    if (tag === 'img') {
      const decoded = dataUrlToBytes(node.getAttribute('src') ?? '');
      if (decoded) {
        blocks.push({ kind: 'image', mime: decoded.mime, bytes: decoded.bytes });
      }
      return;
    }

    Array.from(node.children).forEach(walk);
  };

  Array.from(doc.body.children).forEach(walk);
  return blocks;
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = sanitizeWinAnsi(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function convertDocxToPdf(file: File): Promise<WordToPdfResult> {
  const arrayBuffer = await file.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new PdfProcessingError('The selected DOCX file is empty.');
  }

  const mammoth = await import('mammoth');
  let htmlResult;
  try {
    htmlResult = await mammoth.convertToHtml({ arrayBuffer });
  } catch {
    throw new PdfProcessingError(
      `Could not parse "${file.name}". Please ensure it is a valid, unencrypted .docx file.`
    );
  }

  const blocks = extractBlocksFromHtml(htmlResult.value);
  if (blocks.length === 0) {
    throw new PdfProcessingError('No readable content was found in this DOCX document.');
  }

  const pdfDoc = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let cursorY = A4_HEIGHT - MARGIN;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < MARGIN) {
      page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      cursorY = A4_HEIGHT - MARGIN;
    }
  };

  for (const block of blocks) {
    if (block.kind === 'heading') {
      const sizeMap: Record<number, number> = { 1: 20, 2: 16, 3: 13.5, 4: 12 };
      const fontSize = sizeMap[block.level] ?? 12;
      const lineHeight = fontSize * 1.4;
      const lines = wrapText(block.text, boldFont, fontSize, CONTENT_WIDTH);
      cursorY -= 6;
      for (const line of lines) {
        ensureSpace(lineHeight);
        page.drawText(line, {
          x: MARGIN,
          y: cursorY - fontSize,
          size: fontSize,
          font: boldFont,
          color: rgb(0.06, 0.09, 0.16),
        });
        cursorY -= lineHeight;
      }
      cursorY -= 6;
    } else if (block.kind === 'paragraph') {
      const fontSize = 11;
      const lineHeight = 16;
      const lines = wrapText(block.text, regularFont, fontSize, CONTENT_WIDTH);
      for (const line of lines) {
        ensureSpace(lineHeight);
        page.drawText(line, {
          x: MARGIN,
          y: cursorY - fontSize,
          size: fontSize,
          font: regularFont,
          color: rgb(0.12, 0.16, 0.23),
        });
        cursorY -= lineHeight;
      }
      cursorY -= 8;
    } else if (block.kind === 'listItem') {
      const fontSize = 11;
      const lineHeight = 16;
      const lines = wrapText(`${block.prefix} ${block.text}`, regularFont, fontSize, CONTENT_WIDTH - 14);
      for (const line of lines) {
        ensureSpace(lineHeight);
        page.drawText(line, {
          x: MARGIN + 14,
          y: cursorY - fontSize,
          size: fontSize,
          font: regularFont,
          color: rgb(0.12, 0.16, 0.23),
        });
        cursorY -= lineHeight;
      }
      cursorY -= 4;
    } else if (block.kind === 'table') {
      const fontSize = 9.5;
      const lineHeight = 13;
      const padding = 5;
      for (const row of block.rows) {
        const colCount = Math.max(1, row.length);
        const colWidth = CONTENT_WIDTH / colCount;
        const wrappedCells = row.map((cell) =>
          wrapText(cell, regularFont, fontSize, Math.max(20, colWidth - padding * 2))
        );
        const maxLines = Math.max(1, ...wrappedCells.map((c) => c.length));
        const rowHeight = maxLines * lineHeight + padding * 2;
        ensureSpace(rowHeight);

        row.forEach((_, colIdx) => {
          const cellX = MARGIN + colIdx * colWidth;
          page.drawRectangle({
            x: cellX,
            y: cursorY - rowHeight,
            width: colWidth,
            height: rowHeight,
            borderColor: rgb(0.8, 0.84, 0.9),
            borderWidth: 0.75,
          });
          wrappedCells[colIdx].forEach((line, lineIdx) => {
            page.drawText(line, {
              x: cellX + padding,
              y: cursorY - padding - fontSize - lineIdx * lineHeight,
              size: fontSize,
              font: regularFont,
              color: rgb(0.12, 0.16, 0.23),
            });
          });
        });
        cursorY -= rowHeight;
      }
      cursorY -= 10;
    } else if (block.kind === 'image') {
      try {
        const embedded =
          block.mime === 'image/png'
            ? await pdfDoc.embedPng(block.bytes)
            : await pdfDoc.embedJpg(block.bytes);
        const maxImgHeight = A4_HEIGHT - MARGIN * 2;
        const scale = Math.min(
          1,
          CONTENT_WIDTH / embedded.width,
          maxImgHeight / embedded.height
        );
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;
        ensureSpace(drawH + 8);
        page.drawImage(embedded, {
          x: MARGIN,
          y: cursorY - drawH,
          width: drawW,
          height: drawH,
        });
        cursorY -= drawH + 10;
      } catch {
        // Skip unsupported embedded image variants gracefully
      }
    }
  }

  const warnings = htmlResult.messages
    .filter((m) => m.type === 'warning')
    .map((m) => m.message);

  const bytes = await pdfDoc.save();
  return {
    bytes,
    warnings,
    pageCount: pdfDoc.getPageCount(),
  };
}
