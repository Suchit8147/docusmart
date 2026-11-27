import { PDFDocument } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

/**
 * Creates a new PDF containing only the specified 1-based page numbers
 * from the source PDF, in the order provided.
 * Used by both Split PDF and Extract PDF Pages.
 */
export async function extractPagesFromPdf(
  file: File,
  pageNumbers1Based: number[]
): Promise<Uint8Array> {
  if (pageNumbers1Based.length === 0) {
    throw new PdfProcessingError('Select at least one page to include in the output PDF.');
  }

  const sourceDoc = await loadPdfDocument(file);
  const totalPages = sourceDoc.getPageCount();

  for (const pageNum of pageNumbers1Based) {
    if (pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range. This document has ${totalPages} pages.`
      );
    }
  }

  const targetDoc = await PDFDocument.create();
  const zeroBasedIndices = pageNumbers1Based.map((p) => p - 1);
  const copiedPages = await targetDoc.copyPages(sourceDoc, zeroBasedIndices);

  for (const page of copiedPages) {
    targetDoc.addPage(page);
  }

  return await targetDoc.save();
}
