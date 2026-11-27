import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { loadPdfDocument } from '../services/pdf/pdfClient';
import { validateSelectedFiles } from './fileValidation';
import { formatFileSize } from './format';

function makeFile(name: string, sizeBytes: number, type: string): File {
  const content = new Uint8Array(sizeBytes);
  return new File([content], name, { type });
}

describe('formatFileSize', () => {
  it('formats bytes, KB, and MB cleanly', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});

describe('validateSelectedFiles', () => {
  const pdfOptions = {
    acceptedExtensions: ['.pdf'],
    acceptedMimeTypes: ['application/pdf'],
    maxFileSizeBytes: 5 * 1024 * 1024,
    allowMultiple: false,
  };

  it('preserves the original File instance for a valid non-empty PDF', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([300, 400]);
    const pdfBytes = await doc.save();
    const file = new File([new Uint8Array(pdfBytes)], 'EXP2.pdf', {
      type: 'application/pdf',
    });

    const result = validateSelectedFiles([file], pdfOptions);
    expect(result.validFiles).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
    expect(result.validFiles[0]).toBe(file);
    expect(result.validFiles[0] instanceof File).toBe(true);
    expect(result.validFiles[0].size).toBe(pdfBytes.byteLength);

    const loaded = await loadPdfDocument(result.validFiles[0]);
    expect(loaded.getPageCount()).toBe(1);
  });

  it('accepts PDFs even when browser reports empty MIME type', () => {
    const file = makeFile('no-mime.pdf', 2048, '');
    const result = validateSelectedFiles([file], pdfOptions);
    expect(result.validFiles).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects unsupported file types', () => {
    const file = makeFile('notes.txt', 1024, 'text/plain');
    const result = validateSelectedFiles([file], pdfOptions);
    expect(result.validFiles).toHaveLength(0);
    expect(result.errors[0]).toContain('not a supported format');
  });

  it('rejects actual 0-byte empty files', () => {
    const file = makeFile('EXP2.pdf', 0, 'application/pdf');
    const result = validateSelectedFiles([file], pdfOptions);
    expect(result.validFiles).toHaveLength(0);
    expect(result.errors[0]).toContain('is empty (0 B)');
  });

  it('rejects corrupted non-empty PDFs during PDF loading', async () => {
    const corrupt = new File([new Uint8Array([1, 2, 3, 4, 5])], 'corrupt.pdf', {
      type: 'application/pdf',
    });
    const validation = validateSelectedFiles([corrupt], pdfOptions);
    expect(validation.validFiles).toHaveLength(1);
    await expect(loadPdfDocument(validation.validFiles[0])).rejects.toThrow();
  });

  it('rejects files exceeding maxFileSizeBytes', () => {
    const file = makeFile('huge.pdf', 6 * 1024 * 1024, 'application/pdf');
    const result = validateSelectedFiles([file], pdfOptions);
    expect(result.validFiles).toHaveLength(0);
    expect(result.errors[0]).toContain('exceeds');
  });

  it('warns and takes only first file when allowMultiple is false', () => {
    const f1 = makeFile('one.pdf', 512, 'application/pdf');
    const f2 = makeFile('two.pdf', 512, 'application/pdf');
    const result = validateSelectedFiles([f1, f2], pdfOptions);
    expect(result.validFiles).toHaveLength(1);
    expect(result.validFiles[0].name).toBe('one.pdf');
    expect(result.errors[0]).toContain('one file at a time');
  });

  it('accepts multiple valid PDFs when allowMultiple is true', () => {
    const f1 = makeFile('one.pdf', 512, 'application/pdf');
    const f2 = makeFile('two.pdf', 1024, 'application/pdf');
    const result = validateSelectedFiles([f1, f2], {
      ...pdfOptions,
      allowMultiple: true,
    });
    expect(result.validFiles).toHaveLength(2);
    expect(result.errors).toHaveLength(0);
  });
});
