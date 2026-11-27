import { rgb, StandardFonts } from 'pdf-lib';
import { loadPdfDocument, PdfProcessingError, readFileAsUint8Array } from './pdfClient';
import { hexToRgbNormalized } from './watermarkPdf';

export type PdfEditOperation =
  | {
      id: string;
      kind: 'text';
      pageNumber: number;
      text: string;
      x: number;
      y: number;
      fontSize: number;
      colorHex: string;
    }
  | {
      id: string;
      kind: 'rect';
      pageNumber: number;
      x: number;
      y: number;
      width: number;
      height: number;
      colorHex: string;
      filled: boolean;
      opacity: number;
    }
  | {
      id: string;
      kind: 'image';
      pageNumber: number;
      file: File;
      previewUrl: string;
      x: number;
      y: number;
      width: number;
      height: number;
    };

export async function applyPdfEdits(
  file: File,
  operations: PdfEditOperation[]
): Promise<Uint8Array> {
  if (operations.length === 0) {
    throw new PdfProcessingError('Add at least one text, shape, or image edit first.');
  }

  const doc = await loadPdfDocument(file);
  const totalPages = doc.getPageCount();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const op of operations) {
    if (op.pageNumber < 1 || op.pageNumber > totalPages) {
      throw new PdfProcessingError(
        `Page ${op.pageNumber} is out of range (document has ${totalPages} pages).`
      );
    }

    const page = doc.getPage(op.pageNumber - 1);
    const pageSize = page.getSize();

    // Coordinates are provided in top-left UI space (0..pageWidth, 0..pageHeight)
    // Convert Y to PDF bottom-left origin
    if (op.kind === 'text') {
      const text = op.text.trim();
      if (!text) continue;
      const { r, g, b } = hexToRgbNormalized(op.colorHex);
      const pdfY = Math.max(0, pageSize.height - op.y - op.fontSize);
      page.drawText(text, {
        x: Math.max(0, op.x),
        y: pdfY,
        size: op.fontSize,
        font,
        color: rgb(r, g, b),
      });
    } else if (op.kind === 'rect') {
      const { r, g, b } = hexToRgbNormalized(op.colorHex);
      const pdfY = Math.max(0, pageSize.height - op.y - op.height);
      page.drawRectangle({
        x: Math.max(0, op.x),
        y: pdfY,
        width: Math.max(4, op.width),
        height: Math.max(4, op.height),
        color: op.filled ? rgb(r, g, b) : undefined,
        opacity: op.filled ? op.opacity : undefined,
        borderColor: op.filled ? undefined : rgb(r, g, b),
        borderWidth: op.filled ? 0 : 2,
      });
    } else if (op.kind === 'image') {
      const bytes = await readFileAsUint8Array(op.file);
      const lower = op.file.name.toLowerCase();
      const embedded =
        op.file.type === 'image/png' || lower.endsWith('.png')
          ? await doc.embedPng(bytes)
          : await doc.embedJpg(bytes);
      const pdfY = Math.max(0, pageSize.height - op.y - op.height);
      page.drawImage(embedded, {
        x: Math.max(0, op.x),
        y: pdfY,
        width: Math.max(10, op.width),
        height: Math.max(10, op.height),
      });
    }
  }

  return await doc.save();
}
