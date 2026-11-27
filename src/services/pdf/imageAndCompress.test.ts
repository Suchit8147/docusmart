import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { compressPdf } from './compressPdf';
import { imagesToPdf } from './imageToPdf';

/** Wraps raw scanlines in a valid zlib stored (uncompressed) DEFLATE stream. */
function zlibStore(data: Uint8Array): Uint8Array {
  const len = data.length;
  const out = new Uint8Array(2 + 5 + len + 4);
  out[0] = 0x78; // CMF
  out[1] = 0x01; // FLG
  out[2] = 0x01; // BFINAL=1, BTYPE=00 (no compression)
  out[3] = len & 0xff;
  out[4] = (len >>> 8) & 0xff;
  const nlen = (~len) & 0xffff;
  out[5] = nlen & 0xff;
  out[6] = (nlen >>> 8) & 0xff;
  out.set(data, 7);

  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < len; i++) {
    s1 = (s1 + data[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  const adler = ((s2 << 16) | s1) >>> 0;
  const view = new DataView(out.buffer);
  view.setUint32(7 + len, adler, false);
  return out;
}

// CRC32 helper for generating valid PNG chunks in tests
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crcInput = chunk.subarray(4, 8 + data.length);
  view.setUint32(8 + data.length, crc32(crcInput), false);
  return chunk;
}

/** Creates a valid RGBA PNG (with transparency) of arbitrary dimensions. */
function createRgbaPngFile(name: string, width: number, height: number): File {
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA (with alpha transparency)

  const stride = 1 + width * 4;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter type 0
    for (let x = 0; x < width; x++) {
      const offset = y * stride + 1 + x * 4;
      raw[offset] = 37;
      raw[offset + 1] = 99;
      raw[offset + 2] = 235;
      raw[offset + 3] = 128; // semi-transparent
    }
  }
  const idatData = zlibStore(raw);

  const ihdr = makePngChunk('IHDR', ihdrData);
  const idat = makePngChunk('IDAT', idatData);
  const iend = makePngChunk('IEND', new Uint8Array(0));

  const total = new Uint8Array(sig.length + ihdr.length + idat.length + iend.length);
  let pos = 0;
  for (const part of [sig, ihdr, idat, iend]) {
    total.set(part, pos);
    pos += part.length;
  }

  return new File([total], name, { type: 'image/png' });
}

// Valid minimal 1x1 JPEG binary
const TINY_JPEG_BYTES = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43,
  0x00, 0x03, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03, 0x03, 0x03, 0x03, 0x04,
  0x03, 0x03, 0x04, 0x05, 0x08, 0x05, 0x05, 0x04, 0x04, 0x05, 0x0a, 0x07,
  0x07, 0x06, 0x08, 0x0c, 0x0a, 0x0c, 0x0c, 0x0b, 0x0a, 0x0b, 0x0b, 0x0d,
  0x0e, 0x12, 0x10, 0x0d, 0x0e, 0x11, 0x0e, 0x0b, 0x0b, 0x10, 0x16, 0x10,
  0x11, 0x13, 0x14, 0x15, 0x15, 0x15, 0x0c, 0x0f, 0x17, 0x18, 0x16, 0x14,
  0x18, 0x12, 0x14, 0x15, 0x14, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01,
  0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00, 0x14, 0x00, 0x01,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x09, 0xff, 0xc4, 0x00, 0x14, 0x10, 0x01, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
  0xd2, 0xcf, 0x20, 0xff, 0xd9,
]);

describe('imagesToPdf', () => {
  it('converts multiple JPG and transparent PNG images into A4 portrait PDF', async () => {
    const jpg1 = new File([TINY_JPEG_BYTES], 'photo1.jpg', { type: 'image/jpeg' });
    const jpg2 = new File([TINY_JPEG_BYTES], 'photo2.jpeg', { type: 'image/jpeg' });
    const pngAlpha = createRgbaPngFile('logo.png', 120, 60);

    const bytes = await imagesToPdf([jpg1, pngAlpha, jpg2], {
      pageSize: 'a4',
      orientation: 'portrait',
      fit: 'contain',
      marginPt: 36,
    });

    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(3);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
  });

  it('supports Letter landscape and Cover fit', async () => {
    const png1 = createRgbaPngFile('wide.png', 200, 100);
    const bytes = await imagesToPdf([png1], {
      pageSize: 'letter',
      orientation: 'landscape',
      fit: 'cover',
      marginPt: 18,
    });

    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBe(792);
    expect(height).toBe(612);
  });

  it('supports Original image dimensions', async () => {
    const png = createRgbaPngFile('custom.png', 150, 90);
    const bytes = await imagesToPdf([png], {
      pageSize: 'original',
      orientation: 'portrait',
      fit: 'contain',
      marginPt: 10,
    });

    const doc = await PDFDocument.load(bytes);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBe(170);
    expect(height).toBe(110);
  });

  it('rejects corrupted image files gracefully', async () => {
    const bad = new File([new Uint8Array([1, 2, 3, 4])], 'broken.jpg', {
      type: 'image/jpeg',
    });
    await expect(
      imagesToPdf([bad], {
        pageSize: 'a4',
        orientation: 'portrait',
        fit: 'contain',
        marginPt: 0,
      })
    ).rejects.toThrow('corrupted');
  });
});

describe('compressPdf (basic, strong & target-size engine)', () => {
  it('returns a valid PDF and accurately reports when an already-compact PDF does not compress', async () => {
    const src = await PDFDocument.create();
    src.addPage([300, 400]);
    const srcBytes = await src.save({ useObjectStreams: true });
    const file = new File([new Uint8Array(srcBytes)], 'tiny.pdf', {
      type: 'application/pdf',
    });

    const result = await compressPdf(file, { mode: 'basic' });
    expect(result.originalSize).toBe(file.size);
    expect(result.outputSize).toBe(result.bytes.byteLength);
    expect(result.selectableTextPreserved).toBe(true);
    expect(result.rasterizedPages).toBe(false);

    const parsed = await PDFDocument.load(result.bytes);
    expect(parsed.getPageCount()).toBe(1);

    if (result.outputSize >= result.originalSize) {
      expect(result.didReduce).toBe(false);
      expect(result.reductionPercent).toBe(0);
    }
  });

  it('optimizes an uncompressed ~130 KB text + vector PDF while preserving page dimensions and selectable text', async () => {
    const src = await PDFDocument.create();
    src.setTitle('Large Metadata Title That Can Be Stripped');
    src.setAuthor('DocuSmart Test');

    for (let i = 0; i < 60; i++) {
      const page = src.addPage([595, 842]);
      page.drawText(`DocuSmart compression test page ${i + 1} with selectable text.`, {
        x: 40,
        y: 760,
      });
      page.drawRectangle({ x: 40, y: 700, width: 200, height: 20 });
    }

    const uncompressedBytes = await src.save({ useObjectStreams: false });
    const file = new File([new Uint8Array(uncompressedBytes)], 'report-130kb.pdf', {
      type: 'application/pdf',
    });

    const result = await compressPdf(file, { mode: 'basic' });
    const parsed = await PDFDocument.load(result.bytes);
    expect(parsed.getPageCount()).toBe(60);
    expect(parsed.getPage(0).getSize()).toEqual({ width: 595, height: 842 });
    expect(result.didReduce).toBe(true);
    expect(result.reductionPercent).toBeGreaterThan(0);
    expect(result.selectableTextPreserved).toBe(true);
    expect(result.rasterizedPages).toBe(false);
  });

  it('validates target sizes and tracks whether target is actually reached', async () => {
    const src = await PDFDocument.create();
    for (let i = 0; i < 25; i++) {
      const page = src.addPage([400, 600]);
      page.drawText(`Target test page ${i + 1}`, { x: 40, y: 500 });
    }
    const uncompressedBytes = await src.save({ useObjectStreams: false });
    const file = new File([new Uint8Array(uncompressedBytes)], 'target.pdf', {
      type: 'application/pdf',
    });

    await expect(
      compressPdf(file, { mode: 'target', targetBytes: 0 })
    ).rejects.toThrow('positive target');

    await expect(
      compressPdf(file, { mode: 'target', targetBytes: file.size + 100 })
    ).rejects.toThrow('smaller than the original');

    // Achievable target (80% of uncompressed size)
    const achievable = await compressPdf(file, {
      mode: 'target',
      qualityPreset: 'balanced',
      targetBytes: Math.round(file.size * 0.8),
    });
    expect(achievable.targetReached).toBe(true);
    expect(achievable.attemptsRun).toBe(1);
    expect(achievable.outputSize).toBeLessThanOrEqual(Math.round(file.size * 0.8));
    expect(achievable.selectableTextPreserved).toBe(true);

    // Unrealistic target (100 bytes) without rasterization
    const unrealistic = await compressPdf(file, {
      mode: 'target',
      qualityPreset: 'high',
      targetBytes: 100,
      allowPageRasterFallback: false,
    });
    expect(unrealistic.targetReached).toBe(false);
    expect(unrealistic.attemptsRun).toBeGreaterThan(1);
    expect(unrealistic.reasonNotReached).toBeDefined();
    expect(unrealistic.outputSize).toBeGreaterThan(100);

    // Consecutive calls on the same File across all presets must never detach buffers
    for (const preset of ['high', 'balanced', 'maximum'] as const) {
      const consecutive = await compressPdf(file, {
        mode: 'target',
        qualityPreset: preset,
        targetBytes: Math.round(file.size * 0.7),
        allowPageRasterFallback: false,
      });
      const checkDoc = await PDFDocument.load(consecutive.bytes);
      expect(checkDoc.getPageCount()).toBe(25);
    }
  });
});
