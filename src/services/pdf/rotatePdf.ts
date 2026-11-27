import { degrees } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError } from './pdfClient';

export type RotationAngle = 90 | 180 | 270;

export async function rotatePdfPages(
  file: File,
  angle: RotationAngle,
  targetPages: number[] | 'all'
): Promise<Uint8Array> {
  const doc = await loadPdfDocument(file);
  const totalPages = doc.getPageCount();

  const pagesToRotate =
    targetPages === 'all'
      ? Array.from({ length: totalPages }, (_, idx) => idx + 1)
      : targetPages;

  if (pagesToRotate.length === 0) {
    throw new PdfProcessingError('Select at least one page to rotate.');
  }

  for (const pageNum of pagesToRotate) {
    if (pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range. This document has ${totalPages} pages.`
      );
    }
    const page = doc.getPage(pageNum - 1);
    const currentRotation = page.getRotation().angle;
    const nextRotation = (currentRotation + angle) % 360;
    page.setRotation(degrees(nextRotation));
  }

  return await doc.save();
}
