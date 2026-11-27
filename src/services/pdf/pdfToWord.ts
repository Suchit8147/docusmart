import { recognizePdfPages } from './ocrPdf';
import { getFriendlyPdfError, PdfProcessingError, readFileAsUint8Array } from './pdfClient';
import {
  analyzePageLayout,
  type PdfFontStyleInfo,
  type PositionedSpan,
  type RawPdfTextItem,
  type TextAlignment,
} from './pdfLayoutAnalyzer';

export interface PdfToWordOptions {
  useOcrForScanned?: boolean;
  onStatus?: (status: string) => void;
}

export interface PdfToWordResult {
  bytes: Uint8Array;
  pageCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
  usedOcr: boolean;
  warnings: string[];
}

interface ExtractedPdfImage {
  pngBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

function ptToTwip(pt: number): number {
  return Math.max(180, Math.round(pt * 20));
}

async function extractPageImages(
  page: {
    getOperatorList: () => Promise<{ fnArray: number[]; argsArray: unknown[] }>;
    objs: { get: (id: string) => unknown };
  },
  paintImageOpCode: number
): Promise<{ images: ExtractedPdfImage[]; unextractedCount: number }> {
  const images: ExtractedPdfImage[] = [];
  let unextractedCount = 0;

  if (typeof document === 'undefined') {
    return { images, unextractedCount };
  }

  const opList = await page.getOperatorList();
  const seenNames = new Set<string>();

  for (let i = 0; i < opList.fnArray.length; i++) {
    if (opList.fnArray[i] !== paintImageOpCode) continue;
    const args = opList.argsArray[i] as unknown[] | undefined;
    const imgName = typeof args?.[0] === 'string' ? args[0] : null;
    if (!imgName || seenNames.has(imgName)) continue;
    seenNames.add(imgName);

    try {
      const imgObj = page.objs.get(imgName) as
        | {
            width?: number;
            height?: number;
            data?: Uint8ClampedArray | Uint8Array;
            bitmap?: ImageBitmap;
            kind?: number;
          }
        | undefined;

      if (!imgObj || !imgObj.width || !imgObj.height) {
        unextractedCount++;
        continue;
      }

      const canvas = document.createElement('canvas');
      canvas.width = imgObj.width;
      canvas.height = imgObj.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        unextractedCount++;
        continue;
      }

      try {
        if (imgObj.bitmap) {
          ctx.drawImage(imgObj.bitmap, 0, 0);
        } else if (imgObj.data) {
          const expectedRgba = imgObj.width * imgObj.height * 4;
          const expectedRgb = imgObj.width * imgObj.height * 3;
          const rgba = new Uint8ClampedArray(expectedRgba);

          if (imgObj.data.length === expectedRgba) {
            rgba.set(imgObj.data);
          } else if (imgObj.data.length === expectedRgb) {
            for (let p = 0, q = 0; p < imgObj.data.length; p += 3, q += 4) {
              rgba[q] = imgObj.data[p];
              rgba[q + 1] = imgObj.data[p + 1];
              rgba[q + 2] = imgObj.data[p + 2];
              rgba[q + 3] = 255;
            }
          } else {
            unextractedCount++;
            continue;
          }

          ctx.putImageData(new ImageData(rgba, imgObj.width, imgObj.height), 0, 0);
        } else {
          unextractedCount++;
          continue;
        }

        const pngBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (!pngBlob) {
          unextractedCount++;
          continue;
        }

        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        images.push({ pngBytes, widthPx: imgObj.width, heightPx: imgObj.height });
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    } catch {
      unextractedCount++;
    }
  }

  return { images, unextractedCount };
}

function buildTextRuns(
  spans: PositionedSpan[],
  docx: typeof import('docx')
): InstanceType<typeof docx.TextRun>[] {
  return spans.map(
    (s) =>
      new docx.TextRun({
        text: s.text,
        bold: s.isBold,
        italics: s.isItalic,
        font: s.fontFamily,
        size: Math.max(12, Math.round(s.fontSize * 2)),
      })
  );
}

function toDocxAlignment(
  align: TextAlignment,
  docx: typeof import('docx')
): (typeof docx.AlignmentType)[keyof typeof docx.AlignmentType] {
  if (align === 'center') return docx.AlignmentType.CENTER;
  if (align === 'right') return docx.AlignmentType.RIGHT;
  return docx.AlignmentType.LEFT;
}

export async function convertPdfToDocx(
  file: File,
  options: PdfToWordOptions = {}
): Promise<PdfToWordResult> {
  const bytes = await readFileAsUint8Array(file);
  if (bytes.byteLength === 0) {
    throw new PdfProcessingError('The selected PDF file is empty.');
  }

  options.onStatus?.('Analyzing PDF structure and layout...');

  const [{ getDocument, OPS }, { ensurePdfJsWorker }, docx] = await Promise.all([
    import('pdfjs-dist'),
    import('./pdfWorker'),
    import('docx'),
  ]);

  ensurePdfJsWorker();

  let pdfJsDoc: Awaited<ReturnType<typeof getDocument>['promise']> | null = null;

  try {
    pdfJsDoc = await getDocument({ data: bytes }).promise;
    const pageCount = pdfJsDoc.numPages;

    if (pageCount < 1) {
      throw new PdfProcessingError('The PDF contains no pages.');
    }

    const analyzedPages = [];
    const pageImagesList: ExtractedPdfImage[][] = [];
    let totalTextItems = 0;
    let totalUnextractedImages = 0;
    let detectedTableCount = 0;
    let extractedImageCount = 0;

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      options.onStatus?.(`Extracting layout from page ${pageNum} of ${pageCount}...`);
      const page = await pdfJsDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const items = textContent.items as RawPdfTextItem[];
      const styles = textContent.styles as Record<string, PdfFontStyleInfo> | undefined;

      totalTextItems += items.filter((it) => Boolean(it.str && it.str.trim())).length;

      const analyzed = analyzePageLayout(
        items,
        pageNum,
        viewport.width,
        viewport.height,
        styles
      );
      analyzedPages.push(analyzed);

      const { images, unextractedCount } = await extractPageImages(page, OPS.paintImageXObject);
      pageImagesList.push(images);
      extractedImageCount += images.length;
      totalUnextractedImages += unextractedCount;

      page.cleanup();
    }

    // Handle scanned / image-only PDFs
    if (totalTextItems === 0) {
      if (!options.useOcrForScanned) {
        throw new PdfProcessingError(
          'This PDF appears to be scanned or image-only (no selectable text layer found). Enable "Run OCR on scanned PDFs" or use the PDF OCR tool.'
        );
      }

      const allPages = Array.from({ length: pageCount }, (_, i) => i + 1);
      const ocrRes = await recognizePdfPages(file, allPages, (prog) =>
        options.onStatus?.(prog.status)
      );

      const sections = ocrRes.pages.map((p) => {
        const lines = p.text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const children =
          lines.length > 0
            ? lines.map(
                (line) =>
                  new docx.Paragraph({
                    spacing: { after: 120 },
                    children: [new docx.TextRun({ text: line, size: 22, font: 'Calibri' })],
                  })
              )
            : [new docx.Paragraph({ children: [new docx.TextRun('')] })];

        return {
          properties: {
            page: {
              margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 },
            },
          },
          children,
        };
      });

      const ocrDoc = new docx.Document({ sections });
      const ocrBlob = await docx.Packer.toBlob(ocrDoc);
      const ocrBytes = new Uint8Array(await ocrBlob.arrayBuffer());

      return {
        bytes: ocrBytes,
        pageCount,
        paragraphCount: ocrRes.pages.reduce(
          (sum, p) => sum + p.text.split(/\r?\n/).filter((l) => l.trim()).length,
          0
        ),
        tableCount: 0,
        imageCount: 0,
        usedOcr: true,
        warnings: [
          'This PDF had no selectable text layer, so DocuSmart ran English OCR to reconstruct editable paragraphs. Original visual layout and images are not preserved in OCR-to-DOCX mode.',
        ],
      };
    }

    let paragraphCount = 0;

    const sections = analyzedPages.map((pageData, pageIdx) => {
      const sectionChildren: (
        | InstanceType<typeof docx.Paragraph>
        | InstanceType<typeof docx.Table>
      )[] = [];

      const contentWidthPt = Math.max(
        180,
        pageData.widthPt - pageData.marginLeftPt - pageData.marginRightPt
      );

      for (const block of pageData.blocks) {
        if (block.kind === 'heading') {
          const headingMap = {
            1: docx.HeadingLevel.HEADING_1,
            2: docx.HeadingLevel.HEADING_2,
            3: docx.HeadingLevel.HEADING_3,
          };
          sectionChildren.push(
            new docx.Paragraph({
              heading: headingMap[block.level],
              alignment: toDocxAlignment(block.alignment, docx),
              spacing: {
                before: ptToTwip(block.spaceBeforePt) / 10,
                after: ptToTwip(block.spaceAfterPt) / 10,
              },
              children: buildTextRuns(block.spans, docx),
            })
          );
          paragraphCount++;
        } else if (block.kind === 'paragraph') {
          sectionChildren.push(
            new docx.Paragraph({
              alignment: toDocxAlignment(block.alignment, docx),
              spacing: {
                before: Math.round(block.spaceBeforePt * 20),
                after: Math.round(block.spaceAfterPt * 20),
                line: Math.round(block.lineSpacingPt * 20),
              },
              children: buildTextRuns(block.spans, docx),
            })
          );
          paragraphCount++;
        } else if (block.kind === 'table') {
          detectedTableCount++;
          const noBorder = {
            style: docx.BorderStyle.NONE,
            size: 0,
            color: 'FFFFFF',
          };
          const thinBorder = {
            style: docx.BorderStyle.SINGLE,
            size: 4,
            color: 'CBD5E1',
          };
          const cellBorders = block.borderless
            ? { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder }
            : { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

          const rows = block.rows.map(
            (row) =>
              new docx.TableRow({
                children: row.map(
                  (cell, colIdx) =>
                    new docx.TableCell({
                      width: {
                        size: ptToTwip(block.columnWidthsPt[colIdx] ?? 120),
                        type: docx.WidthType.DXA,
                      },
                      borders: cellBorders,
                      children: [
                        new docx.Paragraph({
                          children:
                            cell.spans.length > 0
                              ? buildTextRuns(cell.spans, docx)
                              : [new docx.TextRun('')],
                        }),
                      ],
                    })
                ),
              })
          );

          sectionChildren.push(
            new docx.Table({
              width: { size: ptToTwip(contentWidthPt), type: docx.WidthType.DXA },
              rows,
            })
          );
        }
      }

      // Append extracted images for this page scaled proportionally to content width
      const pageImgs = pageImagesList[pageIdx] ?? [];
      for (const img of pageImgs) {
        const maxPxWidth = Math.round(contentWidthPt * 1.33);
        const scale = img.widthPx > maxPxWidth ? maxPxWidth / img.widthPx : 1;
        const targetW = Math.max(24, Math.round(img.widthPx * scale));
        const targetH = Math.max(24, Math.round(img.heightPx * scale));

        sectionChildren.push(
          new docx.Paragraph({
            spacing: { before: 120, after: 120 },
            children: [
              new docx.ImageRun({
                data: img.pngBytes,
                type: 'png',
                transformation: { width: targetW, height: targetH },
              }),
            ],
          })
        );
      }

      return {
        properties: {
          page: {
            size: {
              width: ptToTwip(pageData.widthPt),
              height: ptToTwip(pageData.heightPt),
            },
            margin: {
              top: ptToTwip(pageData.marginTopPt),
              bottom: ptToTwip(pageData.marginBottomPt),
              left: ptToTwip(pageData.marginLeftPt),
              right: ptToTwip(pageData.marginRightPt),
            },
          },
        },
        children:
          sectionChildren.length > 0
            ? sectionChildren
            : [new docx.Paragraph({ children: [new docx.TextRun('')] })],
      };
    });

    options.onStatus?.('Generating Word (.docx) document...');
    const doc = new docx.Document({ sections });
    const docxBlob = await docx.Packer.toBlob(doc);
    const docxBytes = new Uint8Array(await docxBlob.arrayBuffer());

    const warnings: string[] = [
      'Browser-based PDF to Word preserves page dimensions, margins, font sizes, bold/italic styles, alignment, detected tables/columns, and standard images. Complex vector graphics, floating text boxes, and exact line wrapping may still differ from a server-side LibreOffice conversion.',
    ];
    if (totalUnextractedImages > 0) {
      warnings.push(
        `${totalUnextractedImages} embedded image object(s) used an unsupported color space or mask and could not be extracted in browser mode.`
      );
    }

    return {
      bytes: docxBytes,
      pageCount,
      paragraphCount,
      tableCount: detectedTableCount,
      imageCount: extractedImageCount,
      usedOcr: false,
      warnings,
    };
  } catch (err) {
    throw new PdfProcessingError(
      getFriendlyPdfError(err, 'Failed to convert PDF to Word in the browser.')
    );
  } finally {
    if (pdfJsDoc) {
      await pdfJsDoc.destroy();
    }
  }
}
