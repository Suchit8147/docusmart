import { rgb, StandardFonts } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

export type PageNumberVertical = 'top' | 'bottom';
export type PageNumberAlignment = 'left' | 'center' | 'right';
export type PageNumberFormat = 'number' | 'page-number' | 'x-of-y';

export interface PageNumbersOptions {
  vertical: PageNumberVertical;
  alignment: PageNumberAlignment;
  fontSize: number;
  startNumber: number;
  format: PageNumberFormat;
  targetPages: number[] | 'all';
}

export function formatPageNumberLabel(
  displayNumber: number,
  totalDisplayCount: number,
  format: PageNumberFormat
): string {
  if (format === 'page-number') {
    return `Page ${displayNumber}`;
  }
  if (format === 'x-of-y') {
    return `${displayNumber} of ${totalDisplayCount}`;
  }
  return String(displayNumber);
}

export async function addPageNumbersToPdf(
  file: File,
  options: PageNumbersOptions
): Promise<Uint8Array> {
  const doc = await loadPdfDocument(file);
  const totalPages = doc.getPageCount();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  const fontSize = Math.min(36, Math.max(8, options.fontSize));
  const startNumber = Math.max(1, Math.floor(options.startNumber));
  const marginX = 36;
  const marginY = 26;

  const pagesToNumber =
    options.targetPages === 'all'
      ? Array.from({ length: totalPages }, (_, i) => i + 1)
      : options.targetPages;

  if (pagesToNumber.length === 0) {
    throw new PdfProcessingError('Select at least one page to number.');
  }

  const totalDisplayCount = startNumber + totalPages - 1;

  for (const pageNum of pagesToNumber) {
    if (pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range. This document has ${totalPages} pages.`
      );
    }

    const page = doc.getPage(pageNum - 1);
    const { width, height } = page.getSize();

    const displayNumber = startNumber + (pageNum - 1);
    const label = formatPageNumberLabel(displayNumber, totalDisplayCount, options.format);
    const labelWidth = font.widthOfTextAtSize(label, fontSize);

    let x = (width - labelWidth) / 2;
    if (options.alignment === 'left') {
      x = marginX;
    } else if (options.alignment === 'right') {
      x = Math.max(marginX, width - marginX - labelWidth);
    }

    const y = options.vertical === 'top' ? height - marginY - fontSize : marginY;

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.15, 0.2, 0.28),
    });
  }

  return await doc.save();
}
