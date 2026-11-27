import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun } from 'docx';
import { describe, expect, it } from 'vitest';
import { recognizePdfPages } from './ocrPdf';
import { convertPdfToDocx } from './pdfToWord';
import { convertDocxToPdf } from './wordToPdf';

describe('Word to PDF, PDF to Word, and PDF OCR guards', () => {
  it('rejects empty and corrupted DOCX files in convertDocxToPdf', async () => {
    const emptyDocx = new File([], 'empty.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    await expect(convertDocxToPdf(emptyDocx)).rejects.toThrow('empty');

    const badDocx = new File([new Uint8Array([1, 2, 3, 4])], 'corrupt.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    await expect(convertDocxToPdf(badDocx)).rejects.toThrow('valid, unencrypted .docx');
  });

  it('builds a valid DOCX with headings, paragraphs, and tables via docx', async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              children: [new TextRun('DocuSmart Heading')],
            }),
            new Paragraph({
              children: [new TextRun('Sample paragraph content.')],
            }),
            new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph('Col A')] }),
                    new TableCell({ children: [new Paragraph('Col B')] }),
                  ],
                }),
              ],
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(bytes.byteLength).toBeGreaterThan(500);

    // Verify mammoth parses the generated DOCX cleanly (Node mammoth expects { buffer })
    const mammoth = await import('mammoth');
    const htmlRes = await mammoth.convertToHtml({
      buffer: Buffer.from(bytes),
    } as unknown as { arrayBuffer: ArrayBuffer });
    expect(htmlRes.value).toContain('DocuSmart Heading');
    expect(htmlRes.value).toContain('Sample paragraph content.');
    expect(htmlRes.value).toContain('<table>');
  });

  it('rejects empty PDF in convertPdfToDocx', async () => {
    const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
    await expect(convertPdfToDocx(emptyPdf)).rejects.toThrow('empty');
  });

  it('rejects empty page selection in recognizePdfPages', async () => {
    const pdf = new File([new Uint8Array([37, 80, 68, 70])], 'scan.pdf', {
      type: 'application/pdf',
    });
    await expect(recognizePdfPages(pdf, [])).rejects.toThrow('at least one page');
  });
});
