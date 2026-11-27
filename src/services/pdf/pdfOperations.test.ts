import { degrees, PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { mergePdfs } from './mergePdf';
import { organizePdfPages } from './organizePdf';
import { getPdfPageCount } from './pdfClient';
import { removePagesFromPdf } from './removePagesPdf';
import { rotatePdfPages } from './rotatePdf';
import { extractPagesFromPdf } from './splitPdf';

async function createSamplePdfFile(
  name: string,
  pageCount: number,
  initialRotation = 0
): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([200, 300]);
    if (initialRotation !== 0) {
      page.setRotation(degrees(initialRotation));
    }
  }
  const bytes = await doc.save();
  return new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });
}

describe('PDF operations with pdf-lib', () => {
  it('merges multiple PDFs in order', async () => {
    const f1 = await createSamplePdfFile('a.pdf', 2);
    const f2 = await createSamplePdfFile('b.pdf', 3);

    const mergedBytes = await mergePdfs([f1, f2]);
    const mergedDoc = await PDFDocument.load(mergedBytes);

    expect(mergedDoc.getPageCount()).toBe(5);
  });

  it('rejects merge with fewer than 2 files', async () => {
    const f1 = await createSamplePdfFile('a.pdf', 2);
    await expect(mergePdfs([f1])).rejects.toThrow('at least 2 PDF files');
  });

  it('splits and extracts selected pages', async () => {
    const f = await createSamplePdfFile('source.pdf', 5);
    expect(await getPdfPageCount(f)).toBe(5);

    const extractedBytes = await extractPagesFromPdf(f, [1, 3, 5]);
    const extractedDoc = await PDFDocument.load(extractedBytes);

    expect(extractedDoc.getPageCount()).toBe(3);
  });

  it('rotates pages and preserves existing rotation', async () => {
    const f = await createSamplePdfFile('rot.pdf', 3, 90);

    // Rotate only page 2 by 180 degrees -> 90 + 180 = 270; pages 1 and 3 stay 90
    const rotatedBytes = await rotatePdfPages(f, 180, [2]);
    const rotatedDoc = await PDFDocument.load(rotatedBytes);

    expect(rotatedDoc.getPage(0).getRotation().angle).toBe(90);
    expect(rotatedDoc.getPage(1).getRotation().angle).toBe(270);
    expect(rotatedDoc.getPage(2).getRotation().angle).toBe(90);

    // Rotate all pages of the 90-deg file by 270 -> (90 + 270) % 360 = 0
    const wrappedBytes = await rotatePdfPages(f, 270, 'all');
    const wrappedDoc = await PDFDocument.load(wrappedBytes);
    expect(wrappedDoc.getPage(0).getRotation().angle).toBe(0);
  });

  it('removes selected pages and blocks removing all pages', async () => {
    const f = await createSamplePdfFile('remove.pdf', 5);

    const trimmedBytes = await removePagesFromPdf(f, [2, 4]);
    const trimmedDoc = await PDFDocument.load(trimmedBytes);
    expect(trimmedDoc.getPageCount()).toBe(3);

    await expect(removePagesFromPdf(f, [1, 2, 3, 4, 5])).rejects.toThrow(
      'At least one page must remain'
    );
  });

  it('organizes and reorders pages with organizePdfPages', async () => {
    const f = await createSamplePdfFile('org.pdf', 4);
    const organizedBytes = await organizePdfPages(f, [4, 2, 1]);
    const organizedDoc = await PDFDocument.load(organizedBytes);
    expect(organizedDoc.getPageCount()).toBe(3);

    await expect(organizePdfPages(f, [])).rejects.toThrow('At least one page must remain');
  });
});
