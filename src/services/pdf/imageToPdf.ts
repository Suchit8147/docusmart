import {
  clip,
  endPath,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
} from 'pdf-lib';
import { PdfProcessingError, readFileAsUint8Array } from './pdfClient';

export type PageSizeOption = 'a4' | 'letter' | 'original';
export type PageOrientation = 'portrait' | 'landscape';
export type ImageFitMode = 'contain' | 'cover';

export interface ImageToPdfOptions {
  pageSize: PageSizeOption;
  orientation: PageOrientation;
  fit: ImageFitMode;
  marginPt: number;
}

const PAGE_DIMENSIONS: Record<'a4' | 'letter', [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

function isJpeg(file: File): boolean {
  const name = file.name.toLowerCase();
  return file.type === 'image/jpeg' || name.endsWith('.jpg') || name.endsWith('.jpeg');
}

function isPng(file: File): boolean {
  const name = file.name.toLowerCase();
  return file.type === 'image/png' || name.endsWith('.png');
}

export async function imagesToPdf(
  files: File[],
  options: ImageToPdfOptions
): Promise<Uint8Array> {
  if (files.length === 0) {
    throw new PdfProcessingError('Select at least one JPG or PNG image.');
  }

  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const bytes = await readFileAsUint8Array(file);

    let embeddedImage;
    try {
      if (isJpeg(file)) {
        embeddedImage = await pdfDoc.embedJpg(bytes);
      } else if (isPng(file)) {
        embeddedImage = await pdfDoc.embedPng(bytes);
      } else {
        throw new PdfProcessingError(
          `"${file.name}" is not a supported JPG or PNG image.`
        );
      }
    } catch (err) {
      if (err instanceof PdfProcessingError) throw err;
      throw new PdfProcessingError(
        `Could not read "${file.name}". The image may be corrupted or not a valid JPG/PNG file.`
      );
    }

    const imgWidth = embeddedImage.width;
    const imgHeight = embeddedImage.height;

    if (imgWidth <= 0 || imgHeight <= 0) {
      throw new PdfProcessingError(`"${file.name}" has invalid image dimensions.`);
    }

    const margin = Math.max(0, options.marginPt);

    let pageWidth: number;
    let pageHeight: number;

    if (options.pageSize === 'original') {
      pageWidth = imgWidth + margin * 2;
      pageHeight = imgHeight + margin * 2;
    } else {
      const [baseW, baseH] = PAGE_DIMENSIONS[options.pageSize];
      if (options.orientation === 'landscape') {
        pageWidth = baseH;
        pageHeight = baseW;
      } else {
        pageWidth = baseW;
        pageHeight = baseH;
      }
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const contentWidth = Math.max(1, pageWidth - margin * 2);
    const contentHeight = Math.max(1, pageHeight - margin * 2);

    const scale =
      options.fit === 'cover'
        ? Math.max(contentWidth / imgWidth, contentHeight / imgHeight)
        : Math.min(contentWidth / imgWidth, contentHeight / imgHeight);

    const drawWidth = imgWidth * scale;
    const drawHeight = imgHeight * scale;
    const x = margin + (contentWidth - drawWidth) / 2;
    const y = margin + (contentHeight - drawHeight) / 2;

    if (options.fit === 'cover') {
      // Clip to content box so Cover fills cleanly without overflowing margins
      page.pushOperators(
        pushGraphicsState(),
        rectangle(margin, margin, contentWidth, contentHeight),
        clip(),
        endPath()
      );
      page.drawImage(embeddedImage, { x, y, width: drawWidth, height: drawHeight });
      page.pushOperators(popGraphicsState());
    } else {
      page.drawImage(embeddedImage, { x, y, width: drawWidth, height: drawHeight });
    }
  }

  return await pdfDoc.save();
}
