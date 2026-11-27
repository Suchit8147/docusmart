import { PDFDocument } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

/**
 * Reorders and/or removes pages from a PDF according to `pageOrder1Based`.
 * Example: [3, 1, 2] places original page 3 first, then 1, then 2 (and drops any omitted pages).
 */
export async function organizePdfPages(
  file: File,
  pageOrder1Based: number[]
): Promise<Uint8Array> {
  if (pageOrder1Based.length === 0) {
    throw new PdfProcessingError('At least one page must remain in the organized PDF.');
  }

  const sourceDoc = await loadPdfDocument(file);
  const totalPages = sourceDoc.getPageCount();

  for (const pageNum of pageOrder1Based) {
    if (pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range. This document has ${totalPages} pages.`
      );
    }
  }

  const targetDoc = await PDFDocument.create();
  const indices = pageOrder1Based.map((p) => p - 1);
  const copiedPages = await targetDoc.copyPages(sourceDoc, indices);

  for (const page of copiedPages) {
    targetDoc.addPage(page);
  }

  return await targetDoc.save();
}
