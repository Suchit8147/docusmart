import { PDFDocument } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new PdfProcessingError('Select at least 2 PDF files to merge.');
  }

  const mergedDoc = await PDFDocument.create();

  for (const file of files) {
    const sourceDoc = await loadPdfDocument(file);
    const pageIndices = sourceDoc.getPageIndices();
    const copiedPages = await mergedDoc.copyPages(sourceDoc, pageIndices);
    for (const page of copiedPages) {
      mergedDoc.addPage(page);
    }
  }

  return await mergedDoc.save();
}
