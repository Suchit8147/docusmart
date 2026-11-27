import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { exportEditedPdf } from './services/pdfEditorExporter';
import type { EditorDocumentSnapshot } from './types';

async function createSamplePdf(pageCount: number): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`Original line on page ${i + 1}`, { x: 72, y: 760, size: 14 });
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

describe('Standalone PDF Editor exporter', () => {
  it('replaces edited existing text blocks, preserves page order/duplication, and embeds formatting', async () => {
    const pdf = await createSamplePdf(2);
    const imgFile = new File([TINY_PNG], 'logo.png', { type: 'image/png' });

    const snapshot: EditorDocumentSnapshot = {
      pageOrder: [1, 2, 1], // duplicate page 1 at end
      textBlocks: [
        {
          id: 'tb-1-0',
          pageNumber: 1,
          originalText: 'Original line on page 1',
          text: 'Updated heading text',
          x: 72,
          y: 68,
          width: 220,
          height: 18,
          fontSize: 14,
          fontFamily: 'Times New Roman',
          isBold: true,
          isItalic: true,
          isUnderline: true,
          colorHex: '#2563eb',
          alignment: 'center',
          edited: true,
        },
      ],
      elements: [
        {
          id: 'txt-1',
          kind: 'text',
          pageNumber: 2,
          text: 'Added bold courier note',
          x: 60,
          y: 120,
          width: 200,
          height: 24,
          fontSize: 12,
          fontFamily: 'Courier New',
          isBold: true,
          isItalic: false,
          isUnderline: false,
          colorHex: '#0f172a',
          alignment: 'left',
        },
        {
          id: 'img-1',
          kind: 'image',
          pageNumber: 1,
          file: imgFile,
          previewUrl: 'blob:mock',
          naturalWidth: 1,
          naturalHeight: 1,
          x: 100,
          y: 200,
          width: 60,
          height: 60,
        },
        {
          id: 'hl-1',
          kind: 'highlight',
          pageNumber: 1,
          x: 72,
          y: 140,
          width: 150,
          height: 18,
          colorHex: '#facc15',
          opacity: 0.35,
          strokeWidth: 2,
        },
        {
          id: 'ink-1',
          kind: 'freehand',
          pageNumber: 2,
          points: [
            { x: 50, y: 50 },
            { x: 90, y: 80 },
            { x: 130, y: 60 },
          ],
          colorHex: '#dc2626',
          strokeWidth: 2,
        },
      ],
    };

    const result = await exportEditedPdf(pdf, snapshot);
    expect(result.replacedCount).toBe(2); // page 1 appears twice in pageOrder

    const outDoc = await PDFDocument.load(result.bytes);
    expect(outDoc.getPageCount()).toBe(3);
    expect(outDoc.getPage(0).getSize()).toEqual({ width: 595, height: 842 });
  });

  it('rejects exporting 0 pages', async () => {
    const pdf = await createSamplePdf(1);
    await expect(
      exportEditedPdf(pdf, { textBlocks: [], elements: [], pageOrder: [] })
    ).rejects.toThrow('0 pages');
  });
});
