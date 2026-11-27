import { PDFDocument } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

export async function removePagesFromPdf(
  file: File,
  pagesToRemove1Based: number[]
): Promise<Uint8Array> {
  if (pagesToRemove1Based.length === 0) {
    throw new PdfProcessingError('Select at least one page to remove.');
  }

  const sourceDoc = await loadPdfDocument(file);
  const totalPages = sourceDoc.getPageCount();
  const removeSet = new Set(pagesToRemove1Based);

  for (const pageNum of removeSet) {
    if (pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range. This document has ${totalPages} pages.`
      );
    }
  }

  const remainingIndices: number[] = [];
  for (let i = 0; i < totalPages; i++) {
    if (!removeSet.has(i + 1)) {
      remainingIndices.push(i);
    }
  }

  if (remainingIndices.length === 0) {
    throw new PdfProcessingError(
      'Cannot remove all pages. At least one page must remain in the PDF.'
    );
  }

  const targetDoc = await PDFDocument.create();
  const copiedPages = await targetDoc.copyPages(sourceDoc, remainingIndices);
  for (const page of copiedPages) {
    targetDoc.addPage(page);
  }

  return await targetDoc.save();
}
