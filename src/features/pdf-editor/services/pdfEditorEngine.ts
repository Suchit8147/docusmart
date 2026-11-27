import type { EditorFontFamily, ExtractedTextBlock, PageMeta } from '../types';

interface RawTextItem {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  fontName?: string;
}

function mapFontFamily(
  fontName: string | undefined,
  styles: Record<string, { fontFamily?: string }> | undefined
): { fontFamily: EditorFontFamily; isBold: boolean; isItalic: boolean } {
  const styleFamily = fontName && styles?.[fontName]?.fontFamily ? styles[fontName].fontFamily! : '';
  const combined = `${fontName ?? ''} ${styleFamily}`.trim();

  const isBold = /bold|black|heavy|semibold|demi/i.test(combined);
  const isItalic = /italic|oblique|slant/i.test(combined);

  let fontFamily: EditorFontFamily = 'Helvetica';
  if (/times|serif|georgia|garamond/i.test(combined)) {
    fontFamily = 'Times New Roman';
  } else if (/courier|mono|consolas/i.test(combined)) {
    fontFamily = 'Courier New';
  }

  return { fontFamily, isBold, isItalic };
}

export interface LoadedEditorDocument {
  pages: PageMeta[];
  textBlocks: ExtractedTextBlock[];
  isScanned: boolean;
}

export async function loadPdfForEditor(file: File): Promise<LoadedEditorDocument> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength === 0) {
    throw new Error('The selected PDF file is empty (0 B).');
  }

  const [{ getDocument }, { ensurePdfJsWorker }] = await Promise.all([
    import('pdfjs-dist'),
    import('../../../services/pdf/pdfWorker'),
  ]);
  ensurePdfJsWorker();

  const doc = await getDocument({ data: bytes }).promise;
  const pages: PageMeta[] = [];
  const textBlocks: ExtractedTextBlock[] = [];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  try {
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });

      // Render thumbnail (up to first 40 pages to keep memory bounded)
      let thumbnailUrl: string | undefined;
      if (ctx && pageNum <= 40) {
        const thumbVp = page.getViewport({ scale: 0.25 });
        canvas.width = Math.max(1, Math.floor(thumbVp.width));
        canvas.height = Math.max(1, Math.floor(thumbVp.height));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport: thumbVp }).promise;
        thumbnailUrl = canvas.toDataURL('image/jpeg', 0.72);
      }

      pages.push({
        pageNumber: pageNum,
        widthPt: viewport.width,
        heightPt: viewport.height,
        thumbnailUrl,
      });

      // Extract text items and group into editable horizontal blocks
      const textContent = await page.getTextContent();
      const items = textContent.items as RawTextItem[];
      const styles = textContent.styles as Record<string, { fontFamily?: string }> | undefined;

      const rawSpans: ExtractedTextBlock[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const raw = item.str ?? '';
        if (!raw.trim()) continue;

        const tr = item.transform ?? [12, 0, 0, 12, 72, viewport.height - 72];
        const fontSize = Math.max(6, Math.abs(tr[0]) || Math.abs(tr[3]) || item.height || 12);
        const x = tr[4] ?? 0;
        const yBottom = tr[5] ?? 0;
        const yTop = Math.max(0, viewport.height - yBottom - fontSize);
        const width = Math.max(item.width ?? raw.length * fontSize * 0.5, 8);
        const { fontFamily, isBold, isItalic } = mapFontFamily(item.fontName, styles);

        rawSpans.push({
          id: `tb-${pageNum}-${i}`,
          pageNumber: pageNum,
          originalText: raw,
          text: raw,
          x,
          y: yTop,
          width,
          height: fontSize * 1.25,
          fontSize,
          fontFamily,
          isBold,
          isItalic,
          isUnderline: false,
          colorHex: '#0f172a',
          alignment: 'left',
          edited: false,
        });
      }

      // Merge adjacent spans on the same horizontal line within normal word spacing
      rawSpans.sort((a, b) => a.y - b.y || a.x - b.x);
      const mergedBlocks: ExtractedTextBlock[] = [];

      for (const span of rawSpans) {
        const prev = mergedBlocks[mergedBlocks.length - 1];
        if (
          prev &&
          Math.abs(prev.y - span.y) <= Math.max(3, prev.fontSize * 0.35) &&
          span.x - (prev.x + prev.width) <= Math.max(12, prev.fontSize * 1.1) &&
          span.x >= prev.x - 4
        ) {
          const needsSpace =
            !prev.text.endsWith(' ') &&
            !span.text.startsWith(' ') &&
            span.x - (prev.x + prev.width) > prev.fontSize * 0.15;
          const joiner = needsSpace ? ' ' : '';
          prev.text = `${prev.text}${joiner}${span.text}`;
          prev.originalText = prev.text;
          prev.width = Math.max(prev.width, span.x + span.width - prev.x);
          prev.height = Math.max(prev.height, span.height);
        } else {
          mergedBlocks.push({ ...span });
        }
      }

      textBlocks.push(...mergedBlocks);
      page.cleanup();
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    await doc.destroy();
  }

  return {
    pages,
    textBlocks,
    isScanned: textBlocks.length === 0,
  };
}

export async function renderEditorPageToCanvas(
  file: File,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale: number
): Promise<void> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const [{ getDocument }, { ensurePdfJsWorker }] = await Promise.all([
    import('pdfjs-dist'),
    import('../../../services/pdf/pdfWorker'),
  ]);
  ensurePdfJsWorker();

  const doc = await getDocument({ data: bytes }).promise;
  try {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    page.cleanup();
  } finally {
    await doc.destroy();
  }
}

export async function ocrPageToEditableBlocks(
  file: File,
  pageNumber: number
): Promise<ExtractedTextBlock[]> {
  const [{ getDocument }, { ensurePdfJsWorker }, { createWorker }] = await Promise.all([
    import('pdfjs-dist'),
    import('../../../services/pdf/pdfWorker'),
    import('tesseract.js'),
  ]);
  ensurePdfJsWorker();

  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await getDocument({ data: bytes }).promise;
  const worker = await createWorker('eng');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  try {
    const page = await doc.getPage(pageNumber);
    const renderScale = 2;
    const viewport = page.getViewport({ scale: renderScale });

    if (!ctx) return [];
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    page.cleanup();

    const { data } = await worker.recognize(canvas);
    const lines = data.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const baseVp = page.getViewport({ scale: 1 });
    return lines.map((line, idx) => ({
      id: `ocr-${pageNumber}-${idx}-${Date.now()}`,
      pageNumber,
      originalText: '',
      text: line,
      x: 48,
      y: 48 + idx * 20,
      width: Math.max(120, baseVp.width - 96),
      height: 16,
      fontSize: 12,
      fontFamily: 'Helvetica' as EditorFontFamily,
      isBold: false,
      isItalic: false,
      isUnderline: false,
      colorHex: '#0f172a',
      alignment: 'left' as const,
      edited: true,
    }));
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    await worker.terminate();
    await doc.destroy();
  }
}
