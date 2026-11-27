import { PDFDocument } from 'pdf-lib';

export class PdfProcessingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfProcessingError';
  }
}

export function getFriendlyPdfError(err: unknown, fallback: string): string {
  if (err instanceof PdfProcessingError) {
    return err.message;
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes('encrypt') || msg.includes('password')) {
      return 'This PDF is password-protected or encrypted and cannot be processed in the browser.';
    }
    if (msg.includes('failed to parse') || msg.includes('no pdf header')) {
      return 'The selected file does not appear to be a valid PDF document.';
    }
    return err.message;
  }
  return fallback;
}

export async function readFileAsUint8Array(file: File): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  return new Uint8Array(buffer);
}

export async function loadPdfDocument(file: File): Promise<PDFDocument> {
  try {
    const bytes = await readFileAsUint8Array(file);
    return await PDFDocument.load(bytes);
  } catch (err) {
    throw new PdfProcessingError(
      getFriendlyPdfError(err, `Failed to load "${file.name}". Please ensure it is a valid PDF.`)
    );
  }
}

export async function getPdfPageCount(file: File): Promise<number> {
  const doc = await loadPdfDocument(file);
  return doc.getPageCount();
}
