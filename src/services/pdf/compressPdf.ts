import { PDFArray, PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import {
  getFriendlyPdfError,
  PdfProcessingError,
} from './pdfClient';

export type CompressionMode = 'basic' | 'strong' | 'target';
export type QualityPreset = 'high' | 'balanced' | 'maximum';

export interface CompressionOptions {
  mode: CompressionMode;
  qualityPreset?: QualityPreset;
  targetBytes?: number;
  jpegQuality?: number;
  resolutionScale?: number;
  allowPageRasterFallback?: boolean;
  onStatus?: (status: string) => void;
}

export interface CompressionResult {
  bytes: Uint8Array;
  originalSize: number;
  outputSize: number;
  savedBytes: number;
  reductionPercent: number;
  didReduce: boolean;
  mode: CompressionMode;
  qualityPreset: QualityPreset;
  strategyLabel: string;
  attemptsRun: number;
  targetBytes?: number;
  targetReached?: boolean;
  rasterizedPages: boolean;
  selectableTextPreserved: boolean;
  note: string;
  reasonNotReached?: string;
}

interface QualityProfile {
  attempts: { label: string; quality: number; scale: number }[];
  rasterAttempts: { label: string; quality: number; scale: number }[];
}

const QUALITY_PROFILES: Record<QualityPreset, QualityProfile> = {
  high: {
    attempts: [
      { label: 'Embedded Images (High 82%)', quality: 0.82, scale: 1.0 },
      { label: 'Embedded Images (High 72%)', quality: 0.72, scale: 0.9 },
      { label: 'Embedded Images (High 65%)', quality: 0.65, scale: 0.82 },
    ],
    rasterAttempts: [
      { label: 'Page Rasterization (High 75%)', quality: 0.75, scale: 1.15 },
      { label: 'Page Rasterization (High 62%)', quality: 0.62, scale: 0.95 },
    ],
  },
  balanced: {
    attempts: [
      { label: 'Embedded Images (High 80%)', quality: 0.8, scale: 1.0 },
      { label: 'Embedded Images (Moderate 62%)', quality: 0.62, scale: 0.9 },
      { label: 'Embedded Images (Scaled 50%)', quality: 0.5, scale: 0.72 },
    ],
    rasterAttempts: [
      { label: 'Page Rasterization (Balanced 60%)', quality: 0.6, scale: 1.0 },
      { label: 'Page Rasterization (Balanced 45%)', quality: 0.45, scale: 0.82 },
      { label: 'Page Rasterization (Balanced 34%)', quality: 0.34, scale: 0.7 },
    ],
  },
  maximum: {
    attempts: [
      { label: 'Embedded Images (High 78%)', quality: 0.78, scale: 1.0 },
      { label: 'Embedded Images (Moderate 58%)', quality: 0.58, scale: 0.85 },
      { label: 'Embedded Images (Compact 42%)', quality: 0.42, scale: 0.68 },
      { label: 'Embedded Images (Maximum 30%)', quality: 0.3, scale: 0.52 },
    ],
    rasterAttempts: [
      { label: 'Page Rasterization (Compact 50%)', quality: 0.5, scale: 0.9 },
      { label: 'Page Rasterization (Maximum 34%)', quality: 0.34, scale: 0.72 },
      { label: 'Page Rasterization (Minimum 25%)', quality: 0.25, scale: 0.58 },
      { label: 'Page Rasterization (Ultra-Compact 20%)', quality: 0.2, scale: 0.48 },
    ],
  },
};

function buildResult(params: {
  bytes: Uint8Array;
  originalSize: number;
  mode: CompressionMode;
  qualityPreset: QualityPreset;
  strategyLabel: string;
  attemptsRun: number;
  targetBytes?: number;
  rasterizedPages: boolean;
  note: string;
  reasonNotReached?: string;
}): CompressionResult {
  const outputSize = params.bytes.byteLength;
  const didReduce = outputSize < params.originalSize;
  const savedBytes = didReduce ? params.originalSize - outputSize : 0;
  const reductionPercent =
    didReduce && params.originalSize > 0
      ? Math.round((savedBytes / params.originalSize) * 1000) / 10
      : 0;

  const targetReached =
    params.targetBytes !== undefined ? outputSize <= params.targetBytes : undefined;

  return {
    bytes: params.bytes,
    originalSize: params.originalSize,
    outputSize,
    savedBytes,
    reductionPercent,
    didReduce,
    mode: params.mode,
    qualityPreset: params.qualityPreset,
    strategyLabel: params.strategyLabel,
    attemptsRun: params.attemptsRun,
    targetBytes: params.targetBytes,
    targetReached,
    rasterizedPages: params.rasterizedPages,
    selectableTextPreserved: !params.rasterizedPages,
    note: params.note,
    reasonNotReached: params.reasonNotReached,
  };
}

function getSingleFilterName(stream: PDFRawStream): PDFName | null {
  const filter = stream.dict.get(PDFName.of('Filter'));
  if (filter instanceof PDFName) return filter;
  if (filter instanceof PDFArray && filter.size() === 1) {
    const first = filter.get(0);
    return first instanceof PDFName ? first : null;
  }
  return null;
}

/**
 * Attempt 1: Basic structural optimization using an independent copy of masterBytes.
 */
async function runBasicOptimization(masterBytes: Uint8Array): Promise<Uint8Array> {
  const freshCopy = masterBytes.slice();
  const sourceDoc = await PDFDocument.load(freshCopy);
  const pageCount = sourceDoc.getPageCount();
  if (pageCount < 1) {
    throw new PdfProcessingError('The PDF contains no pages.');
  }

  try {
    const cleanDoc = await PDFDocument.create();
    const indices = Array.from({ length: pageCount }, (_, i) => i);
    const copied = await cleanDoc.copyPages(sourceDoc, indices);
    for (const page of copied) {
      cleanDoc.addPage(page);
    }

    cleanDoc.setTitle('');
    cleanDoc.setAuthor('');
    cleanDoc.setSubject('');
    cleanDoc.setKeywords([]);
    cleanDoc.setProducer('');
    cleanDoc.setCreator('');

    return await cleanDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });
  } catch {
    // Fallback to in-place object-stream save if copyPages encounters non-standard refs
    return await sourceDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });
  }
}

async function recompressJpegBytesInBrowser(
  jpegBytes: Uint8Array,
  quality: number,
  resolutionScale: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof document === 'undefined') return null;

  const blob = new Blob([jpegBytes.slice()], { type: 'image/jpeg' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode JPEG image'));
      el.src = url;
    });

    const targetW = Math.max(16, Math.round(img.naturalWidth * resolutionScale));
    const targetH = Math.max(16, Math.round(img.naturalHeight * resolutionScale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    try {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
      );
      if (!outBlob) return null;
      const outBytes = new Uint8Array(await outBlob.arrayBuffer());
      return { bytes: outBytes, width: targetW, height: targetH };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function inflateZlibStream(compressed: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    // Read readable concurrently with writing to prevent Web Streams backpressure deadlock
    const [, outBuffer] = await Promise.all([
      writer.write(compressed.slice()).then(() => writer.close()),
      new Response(ds.readable).arrayBuffer(),
    ]);
    return new Uint8Array(outBuffer);
  } catch {
    return null;
  }
}

async function recompressFlateImageInBrowser(
  stream: PDFRawStream,
  quality: number,
  resolutionScale: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof document === 'undefined') return null;

  // Skip images with Predictor or DecodeParms to avoid misinterpreting PNG-filtered rows
  if (stream.dict.has(PDFName.of('DecodeParms'))) return null;

  const wObj = stream.dict.get(PDFName.of('Width'));
  const hObj = stream.dict.get(PDFName.of('Height'));
  const bpcObj = stream.dict.get(PDFName.of('BitsPerComponent'));
  const csObj = stream.dict.get(PDFName.of('ColorSpace'));

  const width = wObj instanceof PDFNumber ? wObj.asNumber() : 0;
  const height = hObj instanceof PDFNumber ? hObj.asNumber() : 0;
  const bpc = bpcObj instanceof PDFNumber ? bpcObj.asNumber() : 8;

  if (width < 16 || height < 16 || bpc !== 8) return null;

  const channels =
    csObj === PDFName.of('DeviceRGB')
      ? 3
      : csObj === PDFName.of('DeviceGray')
        ? 1
        : 0;
  if (channels === 0) return null;

  const rawPixels = await inflateZlibStream(stream.contents);
  if (!rawPixels || rawPixels.byteLength !== width * height * channels) {
    return null;
  }

  const rgba = new Uint8ClampedArray(width * height * 4);
  if (channels === 3) {
    for (let i = 0, j = 0; i < rawPixels.length; i += 3, j += 4) {
      rgba[j] = rawPixels[i];
      rgba[j + 1] = rawPixels[i + 1];
      rgba[j + 2] = rawPixels[i + 2];
      rgba[j + 3] = 255;
    }
  } else {
    for (let i = 0, j = 0; i < rawPixels.length; i++, j += 4) {
      const v = rawPixels[i];
      rgba[j] = v;
      rgba[j + 1] = v;
      rgba[j + 2] = v;
      rgba[j + 3] = 255;
    }
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return null;

  const targetW = Math.max(16, Math.round(width * resolutionScale));
  const targetH = Math.max(16, Math.round(height * resolutionScale));
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = targetW;
  dstCanvas.height = targetH;
  const dstCtx = dstCanvas.getContext('2d');
  if (!dstCtx) {
    srcCanvas.width = 0;
    srcCanvas.height = 0;
    return null;
  }

  try {
    srcCtx.putImageData(new ImageData(rgba, width, height), 0, 0);
    dstCtx.fillStyle = '#ffffff';
    dstCtx.fillRect(0, 0, targetW, targetH);
    dstCtx.drawImage(srcCanvas, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob | null>((resolve) =>
      dstCanvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
    );
    if (!outBlob) return null;
    const outBytes = new Uint8Array(await outBlob.arrayBuffer());
    return { bytes: outBytes, width: targetW, height: targetH };
  } finally {
    srcCanvas.width = 0;
    srcCanvas.height = 0;
    dstCanvas.width = 0;
    dstCanvas.height = 0;
  }
}

/**
 * Recompresses embedded JPEG and supported Flate Image XObjects from a fresh slice
 * of `baseBytes`, preserving selectable text and vector graphics.
 */
async function runEmbeddedImageRecompression(
  baseBytes: Uint8Array,
  quality: number,
  resolutionScale: number
): Promise<{ bytes: Uint8Array; imagesFound: number; imagesRecompressed: number }> {
  const doc = await PDFDocument.load(baseBytes.slice());
  let imagesFound = 0;
  let imagesRecompressed = 0;

  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    if (obj.dict.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
    imagesFound++;

    if (obj.dict.has(PDFName.of('SMask')) || obj.dict.has(PDFName.of('Mask'))) {
      continue;
    }

    const origBytes = obj.contents;
    if (origBytes.byteLength < 3072) continue;

    const filterName = getSingleFilterName(obj);
    let recompressed: { bytes: Uint8Array; width: number; height: number } | null = null;

    if (filterName === PDFName.of('DCTDecode')) {
      recompressed = await recompressJpegBytesInBrowser(
        origBytes,
        quality,
        resolutionScale
      );
    } else if (filterName === PDFName.of('FlateDecode')) {
      recompressed = await recompressFlateImageInBrowser(
        obj,
        quality,
        resolutionScale
      );
    }

    if (!recompressed) continue;

    if (recompressed.bytes.byteLength < origBytes.byteLength) {
      (obj as unknown as { contents: Uint8Array }).contents = recompressed.bytes;
      obj.dict.set(PDFName.of('Width'), doc.context.obj(recompressed.width));
      obj.dict.set(PDFName.of('Height'), doc.context.obj(recompressed.height));
      obj.dict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
      obj.dict.set(PDFName.of('BitsPerComponent'), doc.context.obj(8));
      obj.dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
      obj.dict.set(PDFName.of('Length'), doc.context.obj(recompressed.bytes.byteLength));
      imagesRecompressed++;
    }
  }

  const outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  return { bytes: outBytes, imagesFound, imagesRecompressed };
}

async function canvasToJpegBytes(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode compressed page image.'));
          return;
        }
        blob
          .arrayBuffer()
          .then((buf) => resolve(new Uint8Array(buf)))
          .catch(reject);
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Renders pages via PDF.js using a FRESH copy (`masterBytes.slice()`) so the caller's
 * master ArrayBuffer is NEVER transferred/detached by the PDF.js worker!
 */
async function runPageRasterization(
  masterBytes: Uint8Array,
  quality: number,
  renderScale: number,
  onStatus?: (status: string) => void
): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    throw new PdfProcessingError('Page rasterization requires a browser canvas environment.');
  }

  const [{ getDocument }, { ensurePdfJsWorker }] = await Promise.all([
    import('pdfjs-dist'),
    import('./pdfWorker'),
  ]);
  ensurePdfJsWorker();

  // Always pass a fresh independent ArrayBuffer copy to PDF.js worker
  const workerCopy = masterBytes.slice();
  const pdfJsDoc = await getDocument({ data: workerCopy }).promise;
  const totalPages = pdfJsDoc.numPages;

  const outputDoc = await PDFDocument.create();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    await pdfJsDoc.destroy();
    throw new PdfProcessingError('Could not initialize browser 2D canvas.');
  }

  try {
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onStatus?.(
        `Rasterizing page ${pageNum} of ${totalPages} (${Math.round(quality * 100)}% quality)...`
      );
      const page = await pdfJsDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: renderScale });

      canvas.width = Math.max(1, Math.floor(renderViewport.width));
      canvas.height = Math.max(1, Math.floor(renderViewport.height));

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvas,
        canvasContext: context,
        viewport: renderViewport,
      }).promise;

      const jpegBytes = await canvasToJpegBytes(canvas, quality);
      const embedded = await outputDoc.embedJpg(jpegBytes);
      const outPage = outputDoc.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      page.cleanup();
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    await pdfJsDoc.destroy();
  }

  return await outputDoc.save({ useObjectStreams: true, addDefaultPage: false });
}

async function verifyPdfIntegrity(bytes: Uint8Array): Promise<void> {
  const verified = await PDFDocument.load(bytes.slice());
  if (verified.getPageCount() < 1) {
    throw new PdfProcessingError('Generated PDF failed integrity verification.');
  }
}

export async function compressPdf(
  file: File,
  options: CompressionOptions
): Promise<CompressionResult> {
  const originalSize = file.size;
  if (originalSize === 0) {
    throw new PdfProcessingError('The selected PDF file is empty (0 B).');
  }

  const preset: QualityPreset = options.qualityPreset ?? 'balanced';

  if (options.mode === 'target') {
    if (!options.targetBytes || options.targetBytes <= 0) {
      throw new PdfProcessingError('Enter a valid positive target file size.');
    }
    if (options.targetBytes >= originalSize) {
      throw new PdfProcessingError(
        'Target size must be smaller than the original file size.'
      );
    }
  }

  // Immutable master buffer: never transferred directly to any worker
  const masterBytes = new Uint8Array(await file.arrayBuffer());

  try {
    // Attempt 1: Basic lossless structural optimization
    options.onStatus?.('Attempt 1: Optimizing PDF structure...');
    const basicBytes = await runBasicOptimization(masterBytes);
    let attemptsRun = 1;

    if (options.mode === 'basic') {
      await verifyPdfIntegrity(basicBytes);
      const reduced = basicBytes.byteLength < originalSize;
      return buildResult({
        bytes: basicBytes,
        originalSize,
        mode: 'basic',
        qualityPreset: preset,
        strategyLabel: 'Basic (Lossless Structural)',
        attemptsRun,
        rasterizedPages: false,
        note: reduced
          ? 'Optimized PDF object streams and stripped unused metadata while preserving all selectable text and vector graphics.'
          : 'This PDF is already structurally compact. Basic lossless optimization preserves all text and images without altering quality.',
      });
    }

    const cleanBaseBytes =
      basicBytes.byteLength <= masterBytes.byteLength
        ? basicBytes
        : masterBytes.slice();

    let bestBytes = cleanBaseBytes;
    let bestRasterized = false;
    let bestLabel = 'Basic (Lossless Structural)';

    const updateBest = (candidate: Uint8Array, rasterized: boolean, label: string) => {
      if (candidate.byteLength < bestBytes.byteLength) {
        bestBytes = candidate;
        bestRasterized = rasterized;
        bestLabel = label;
      }
    };

    if (options.mode === 'strong') {
      const quality = Math.min(0.9, Math.max(0.25, options.jpegQuality ?? 0.62));
      const scale = Math.min(1, Math.max(0.45, options.resolutionScale ?? 0.85));

      options.onStatus?.('Recompressing embedded images (preserving text)...');
      attemptsRun++;
      const imgPass = await runEmbeddedImageRecompression(cleanBaseBytes, quality, scale);
      updateBest(
        imgPass.bytes,
        false,
        `Strong (Embedded Images · ${Math.round(quality * 100)}% quality)`
      );

      if (
        imgPass.imagesRecompressed === 0 &&
        options.allowPageRasterFallback &&
        typeof document !== 'undefined'
      ) {
        attemptsRun++;
        const rasterBytes = await runPageRasterization(
          masterBytes,
          quality,
          Math.max(0.7, scale * 1.15),
          options.onStatus
        );
        updateBest(
          rasterBytes,
          true,
          `Strong (Page Rasterization · ${Math.round(quality * 100)}% quality)`
        );

        // If initial raster scale didn't reduce size, try a more compact pass
        if (bestBytes.byteLength >= originalSize) {
          attemptsRun++;
          const compactQ = Math.min(0.45, quality);
          const compactBytes = await runPageRasterization(
            masterBytes,
            compactQ,
            0.85,
            options.onStatus
          );
          updateBest(
            compactBytes,
            true,
            `Strong (Compact Rasterization · ${Math.round(compactQ * 100)}% quality)`
          );
        }
      }

      await verifyPdfIntegrity(bestBytes);
      return buildResult({
        bytes: bestBytes,
        originalSize,
        mode: 'strong',
        qualityPreset: preset,
        strategyLabel: bestLabel,
        attemptsRun,
        rasterizedPages: bestRasterized,
        note: bestRasterized
          ? 'Pages were rasterized as compressed JPEG images to reduce size. Selectable text and vector graphics were converted to images.'
          : bestBytes.byteLength < originalSize
            ? 'Recompressed embedded images while preserving selectable text and vector graphics.'
            : 'No further reduction was achieved at this setting. If this is a scanned PDF, enable page rasterization fallback.',
      });
    }

    // Mode === 'target': Independent multi-attempt compression from cleanBaseBytes / masterBytes
    const targetBytes = options.targetBytes!;
    if (basicBytes.byteLength <= targetBytes) {
      await verifyPdfIntegrity(basicBytes);
      return buildResult({
        bytes: basicBytes,
        originalSize,
        mode: 'target',
        qualityPreset: preset,
        strategyLabel: 'Attempt 1: Basic Lossless Structural',
        attemptsRun,
        targetBytes,
        rasterizedPages: false,
        note: 'Target size reached using lossless structural optimization alone; selectable text is preserved.',
      });
    }

    const profile = QUALITY_PROFILES[preset];
    let lastImagesFound = 0;
    let totalImagesRecompressed = 0;

    for (const step of profile.attempts) {
      attemptsRun++;
      options.onStatus?.(`Attempt ${attemptsRun}: ${step.label}...`);
      const res = await runEmbeddedImageRecompression(
        cleanBaseBytes,
        step.quality,
        step.scale
      );
      lastImagesFound = Math.max(lastImagesFound, res.imagesFound);
      totalImagesRecompressed += res.imagesRecompressed;
      updateBest(res.bytes, false, step.label);

      if (bestBytes.byteLength <= targetBytes) {
        await verifyPdfIntegrity(bestBytes);
        return buildResult({
          bytes: bestBytes,
          originalSize,
          mode: 'target',
          qualityPreset: preset,
          strategyLabel: bestLabel,
          attemptsRun,
          targetBytes,
          rasterizedPages: false,
          note: 'Target size reached by recompressing embedded images while preserving selectable text.',
        });
      }
    }

    if (options.allowPageRasterFallback && typeof document !== 'undefined') {
      for (const rStep of profile.rasterAttempts) {
        attemptsRun++;
        options.onStatus?.(`Attempt ${attemptsRun}: ${rStep.label}...`);
        const rasterBytes = await runPageRasterization(
          masterBytes,
          rStep.quality,
          rStep.scale,
          options.onStatus
        );
        updateBest(rasterBytes, true, rStep.label);

        if (bestBytes.byteLength <= targetBytes) {
          await verifyPdfIntegrity(bestBytes);
          return buildResult({
            bytes: bestBytes,
            originalSize,
            mode: 'target',
            qualityPreset: preset,
            strategyLabel: bestLabel,
            attemptsRun,
            targetBytes,
            rasterizedPages: true,
            note: 'Target size reached via page rasterization. Selectable text and vector graphics were converted to images.',
          });
        }
      }
    }

    await verifyPdfIntegrity(bestBytes);

    const rasterFallbackRan =
      Boolean(options.allowPageRasterFallback) && typeof document !== 'undefined';

    let reasonNotReached: string;
    if (
      preset === 'maximum' &&
      rasterFallbackRan &&
      !bestRasterized &&
      totalImagesRecompressed === 0
    ) {
      reasonNotReached =
        'This PDF is already compact (text/vectors are smaller than rasterized images). Choose a larger target size.';
    } else if (preset === 'maximum' && options.allowPageRasterFallback) {
      reasonNotReached =
        'Minimum readable quality reached for this PDF. Choose a slightly larger target size.';
    } else if (lastImagesFound === 0 && !options.allowPageRasterFallback) {
      reasonNotReached =
        'No embedded images found (text/vector PDF). Enable page rasterization fallback to compress further.';
    } else if (totalImagesRecompressed === 0 && !options.allowPageRasterFallback) {
      reasonNotReached =
        'Embedded images could not be shrunk further. Enable page rasterization fallback to compress full pages.';
    } else if (preset !== 'maximum' && !options.allowPageRasterFallback) {
      reasonNotReached =
        'Reached quality floor for this preset. Try Maximum compression or enable page rasterization.';
    } else if (preset !== 'maximum') {
      reasonNotReached = 'Reached quality floor for this preset. Try Maximum compression.';
    } else {
      reasonNotReached =
        'Reached quality floor for embedded images. Enable page rasterization fallback.';
    }

    return buildResult({
      bytes: bestBytes,
      originalSize,
      mode: 'target',
      qualityPreset: preset,
      strategyLabel: bestLabel,
      attemptsRun,
      targetBytes,
      rasterizedPages: bestRasterized,
      note:
        bestBytes.byteLength < originalSize
          ? 'Returning the smallest valid PDF achieved within the selected quality preset.'
          : 'Could not reduce this PDF below its original size within the selected quality preset.',
      reasonNotReached,
    });
  } catch (err) {
    throw new PdfProcessingError(
      getFriendlyPdfError(err, 'Failed to compress this PDF.')
    );
  }
}
