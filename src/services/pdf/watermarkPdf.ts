import { degrees, rgb, StandardFonts } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

export type WatermarkOrientation = 'diagonal' | 'horizontal';
export type WatermarkPosition =
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export interface WatermarkOptions {
  text: string;
  fontSize: number;
  colorHex: string;
  opacity: number;
  orientation: WatermarkOrientation;
  position: WatermarkPosition;
  targetPages: number[] | 'all';
}

export function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 0.15, g: 0.39, b: 0.92 };
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return { r, g, b };
}

export async function addWatermarkToPdf(
  file: File,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const trimmedText = options.text.trim();
  if (!trimmedText) {
    throw new PdfProcessingError('Enter watermark text before applying.');
  }

  const doc = await loadPdfDocument(file);
  const totalPages = doc.getPageCount();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const { r, g, b } = hexToRgbNormalized(options.colorHex);
  const opacity = Math.min(1, Math.max(0.05, options.opacity));
  const fontSize = Math.min(120, Math.max(8, options.fontSize));
  const angleDeg = options.orientation === 'diagonal' ? 45 : 0;

  const pagesToMark =
    options.targetPages === 'all'
      ? Array.from({ length: totalPages }, (_, i) => i + 1)
      : options.targetPages;

  if (pagesToMark.length === 0) {
    throw new PdfProcessingError('Select at least one page to watermark.');
  }

  const textWidth = font.widthOfTextAtSize(trimmedText, fontSize);
  const textHeight = fontSize;
  const padding = 42;

  for (const pageNum of pagesToMark) {
    if (pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range. This document has ${totalPages} pages.`
      );
    }

    const page = doc.getPage(pageNum - 1);
    const { width, height } = page.getSize();

    let x = (width - textWidth) / 2;
    let y = (height - textHeight) / 2;

    if (options.orientation === 'diagonal') {
      // Adjust center offset when rotated 45 degrees
      const rad = (45 * Math.PI) / 180;
      const dx = (textWidth / 2) * Math.cos(rad) - (textHeight / 2) * Math.sin(rad);
      const dy = (textWidth / 2) * Math.sin(rad) + (textHeight / 2) * Math.cos(rad);

      if (options.position === 'center') {
        x = width / 2 - dx;
        y = height / 2 - dy;
      } else if (options.position === 'top-left') {
        x = padding;
        y = height - padding - textWidth * Math.sin(rad);
      } else if (options.position === 'top-right') {
        x = Math.max(padding, width - padding - textWidth * Math.cos(rad));
        y = height - padding - textWidth * Math.sin(rad);
      } else if (options.position === 'bottom-left') {
        x = padding;
        y = padding;
      } else if (options.position === 'bottom-right') {
        x = Math.max(padding, width - padding - textWidth * Math.cos(rad));
        y = padding;
      }
    } else {
      if (options.position === 'top-left') {
        x = padding;
        y = height - padding - textHeight;
      } else if (options.position === 'top-right') {
        x = Math.max(padding, width - padding - textWidth);
        y = height - padding - textHeight;
      } else if (options.position === 'bottom-left') {
        x = padding;
        y = padding;
      } else if (options.position === 'bottom-right') {
        x = Math.max(padding, width - padding - textWidth);
        y = padding;
      }
    }

    page.drawText(trimmedText, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(r, g, b),
      opacity,
      rotate: degrees(angleDeg),
    });
  }

  return await doc.save();
}
