import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { applyPdfEdits } from './editPdf';
import { addPageNumbersToPdf, formatPageNumberLabel } from './pageNumbersPdf';
import { addWatermarkToPdf } from './watermarkPdf';

async function createSamplePdf(pageCount: number): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    doc.addPage([595, 842]);
  }
  const bytes = await doc.save();
  return new File([new Uint8Array(bytes)], 'sample.pdf', { type: 'application/pdf' });
}

// Valid minimal 1x1 PNG
const TINY_PNG = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0,
  1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248,
  207, 192, 240, 31, 0, 5, 0, 1, 255, 137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68,
  174, 66, 96, 130,
]);

describe('addWatermarkToPdf', () => {
  it('applies diagonal and horizontal watermarks and returns valid PDF', async () => {
    const pdf = await createSamplePdf(3);

    const out = await addWatermarkToPdf(pdf, {
      text: 'CONFIDENTIAL',
      fontSize: 40,
      colorHex: '#2563eb',
      opacity: 0.3,
      orientation: 'diagonal',
      position: 'center',
      targetPages: [1, 3],
    });

    const loaded = await PDFDocument.load(out);
    expect(loaded.getPageCount()).toBe(3);

    const outHoriz = await addWatermarkToPdf(pdf, {
      text: 'DRAFT',
      fontSize: 24,
      colorHex: '#dc2626',
      opacity: 0.5,
      orientation: 'horizontal',
      position: 'bottom-right',
      targetPages: 'all',
    });

    const loadedHoriz = await PDFDocument.load(outHoriz);
    expect(loadedHoriz.getPageCount()).toBe(3);
  });

  it('rejects empty watermark text', async () => {
    const pdf = await createSamplePdf(1);
    await expect(
      addWatermarkToPdf(pdf, {
        text: '   ',
        fontSize: 32,
        colorHex: '#000000',
        opacity: 0.4,
        orientation: 'diagonal',
        position: 'center',
        targetPages: 'all',
      })
    ).rejects.toThrow('Enter watermark text');
  });
});

describe('addPageNumbersToPdf', () => {
  it('formats page number labels correctly', () => {
    expect(formatPageNumberLabel(3, 10, 'number')).toBe('3');
    expect(formatPageNumberLabel(3, 10, 'page-number')).toBe('Page 3');
    expect(formatPageNumberLabel(3, 10, 'x-of-y')).toBe('3 of 10');
  });

  it('adds page numbers with custom alignment and start number', async () => {
    const pdf = await createSamplePdf(4);
    const out = await addPageNumbersToPdf(pdf, {
      vertical: 'top',
      alignment: 'right',
      fontSize: 12,
      startNumber: 5,
      format: 'x-of-y',
      targetPages: 'all',
    });

    const loaded = await PDFDocument.load(out);
    expect(loaded.getPageCount()).toBe(4);
  });
});

describe('applyPdfEdits', () => {
  it('applies text, rectangle/highlight, and PNG image edits to a PDF page', async () => {
    const pdf = await createSamplePdf(2);
    const imgFile = new File([TINY_PNG], 'stamp.png', { type: 'image/png' });

    const out = await applyPdfEdits(pdf, [
      {
        id: 't1',
        kind: 'text',
        pageNumber: 1,
        text: 'Reviewed by DocuSmart',
        x: 72,
        y: 100,
        fontSize: 14,
        colorHex: '#0f172a',
      },
      {
        id: 'r1',
        kind: 'rect',
        pageNumber: 1,
        x: 70,
        y: 130,
        width: 180,
        height: 24,
        colorHex: '#facc15',
        filled: true,
        opacity: 0.35,
      },
      {
        id: 'i1',
        kind: 'image',
        pageNumber: 2,
        file: imgFile,
        previewUrl: 'blob:mock',
        x: 50,
        y: 50,
        width: 80,
        height: 80,
      },
    ]);

    const loaded = await PDFDocument.load(out);
    expect(loaded.getPageCount()).toBe(2);
  });

  it('rejects empty operations list', async () => {
    const pdf = await createSamplePdf(1);
    await expect(applyPdfEdits(pdf, [])).rejects.toThrow('Add at least one');
  });
});
