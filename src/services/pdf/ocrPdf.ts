import { getFriendlyPdfError, PdfProcessingError, readFileAsUint8Array } from './pdfClient';

export interface OcrPageResult {
  pageNumber: number;
  text: string;
}

export interface OcrResult {
  text: string;
  pages: OcrPageResult[];
  processedPages: number;
}

export interface OcrProgress {
  completed: number;
  total: number;
  status: string;
}

export async function recognizePdfPages(
  file: File,
  pageNumbers1Based: number[],
  onProgress?: (progress: OcrProgress) => void
): Promise<OcrResult> {
  if (pageNumbers1Based.length === 0) {
    throw new PdfProcessingError('Select at least one page to run OCR.');
  }

  if (typeof document === 'undefined') {
    throw new PdfProcessingError('PDF OCR requires a browser canvas environment.');
  }

  onProgress?.({
    completed: 0,
    total: pageNumbers1Based.length,
    status: 'Loading PDF.js and English OCR engine...',
  });

  const [{ getDocument }, { ensurePdfJsWorker }, { createWorker }] = await Promise.all([
    import('pdfjs-dist'),
    import('./pdfWorker'),
    import('tesseract.js'),
  ]);

  ensurePdfJsWorker();

  const bytes = await readFileAsUint8Array(file);
  let pdfJsDoc: Awaited<ReturnType<typeof getDocument>['promise']> | null = null;
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    throw new PdfProcessingError('Could not initialize browser 2D canvas for OCR.');
  }

  try {
    pdfJsDoc = await getDocument({ data: bytes }).promise;
    const totalPdfPages = pdfJsDoc.numPages;

    for (const p of pageNumbers1Based) {
      if (p < 1 || p > totalPdfPages) {
        throw new PdfProcessingError(
          `Page ${p} is out of range. This document has ${totalPdfPages} pages.`
        );
      }
    }

    worker = await createWorker('eng');
    const pageResults: OcrPageResult[] = [];

    for (let i = 0; i < pageNumbers1Based.length; i++) {
      const pageNum = pageNumbers1Based[i];
      onProgress?.({
        completed: i,
        total: pageNumbers1Based.length,
        status: `Rendering and recognizing page ${pageNum} (${i + 1} of ${pageNumbers1Based.length})...`,
      });

      const page = await pdfJsDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.0 });

      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;

      const { data } = await worker.recognize(canvas);
      pageResults.push({
        pageNumber: pageNum,
        text: data.text.trim(),
      });

      page.cleanup();
      onProgress?.({
        completed: i + 1,
        total: pageNumbers1Based.length,
        status: `Completed ${i + 1} of ${pageNumbers1Based.length} page${pageNumbers1Based.length === 1 ? '' : 's'}.`,
      });
    }

    const combinedText = pageResults
      .map((p) => `--- Page ${p.pageNumber} ---\n${p.text || '(No text detected on this page)'}`)
      .join('\n\n');

    return {
      text: combinedText,
      pages: pageResults,
      processedPages: pageResults.length,
    };
  } catch (err) {
    throw new PdfProcessingError(
      getFriendlyPdfError(err, 'Failed to recognize text from this PDF.')
    );
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    if (worker) {
      await worker.terminate();
    }
    if (pdfJsDoc) {
      await pdfJsDoc.destroy();
    }
  }
}
