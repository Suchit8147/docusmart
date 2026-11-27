import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ImagePlus, Square, Trash2, Type } from 'lucide-react';
import { Button } from '../ui/Button';
import type { PdfEditOperation } from '../../services/pdf/editPdf';
import { readFileAsUint8Array } from '../../services/pdf/pdfClient';

interface PdfEditorPanelProps {
  file: File;
  pageCount: number;
  operations: PdfEditOperation[];
  onOperationsChange: (ops: PdfEditOperation[]) => void;
}

type EditTab = 'text' | 'rect' | 'image';

export function revokeEditorOperationUrls(ops: PdfEditOperation[]): void {
  for (const op of ops) {
    if (op.kind === 'image' && op.previewUrl) {
      URL.revokeObjectURL(op.previewUrl);
    }
  }
}

export function PdfEditorPanel({
  file,
  pageCount,
  operations,
  onOperationsChange,
}: PdfEditorPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [pageDims, setPageDims] = useState<{ width: number; height: number }>({
    width: 595,
    height: 842,
  });
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const [tab, setTab] = useState<EditTab>('text');

  // Text state
  const [textValue, setTextValue] = useState('Approved');
  const [textSize, setTextSize] = useState(16);
  const [textColor, setTextColor] = useState('#0f172a');
  const [posX, setPosX] = useState(72);
  const [posY, setPosY] = useState(72);

  // Shape state
  const [shapeStyle, setShapeStyle] = useState<'highlight' | 'outline'>('highlight');
  const [shapeColor, setShapeColor] = useState('#facc15');
  const [shapeWidth, setShapeWidth] = useState(180);
  const [shapeHeight, setShapeHeight] = useState(28);

  // Image state
  const [imgWidth, setImgWidth] = useState(140);
  const [imgError, setImgError] = useState<string | null>(null);

  useEffect(() => {
    setActivePage(1);
  }, [file]);

  // Render active PDF page preview via PDF.js
  useEffect(() => {
    let cancelled = false;
    setIsRendering(true);
    setPreviewError(null);

    const renderPage = async () => {
      try {
        const [{ getDocument }, { ensurePdfJsWorker }] = await Promise.all([
          import('pdfjs-dist'),
          import('../../services/pdf/pdfWorker'),
        ]);
        ensurePdfJsWorker();

        const bytes = await readFileAsUint8Array(file);
        const doc = await getDocument({ data: bytes }).promise;
        try {
          const page = await doc.getPage(Math.min(activePage, doc.numPages));
          const viewport = page.getViewport({ scale: 1 });
          if (cancelled) return;

          setPageDims({ width: viewport.width, height: viewport.height });
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              canvas.width = Math.max(1, Math.floor(viewport.width));
              canvas.height = Math.max(1, Math.floor(viewport.height));
              await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            }
          }
          page.cleanup();
        } finally {
          await doc.destroy();
        }
      } catch {
        if (!cancelled) {
          setPreviewError('Could not render PDF page preview.');
        }
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [file, activePage]);

  const handleCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    setPosX(Math.round(relX * pageDims.width));
    setPosY(Math.round(relY * pageDims.height));
  };

  const addTextOp = () => {
    if (!textValue.trim()) return;
    onOperationsChange([
      ...operations,
      {
        id: `txt-${Date.now()}`,
        kind: 'text',
        pageNumber: activePage,
        text: textValue.trim(),
        x: posX,
        y: posY,
        fontSize: textSize,
        colorHex: textColor,
      },
    ]);
  };

  const addShapeOp = () => {
    onOperationsChange([
      ...operations,
      {
        id: `rect-${Date.now()}`,
        kind: 'rect',
        pageNumber: activePage,
        x: posX,
        y: posY,
        width: shapeWidth,
        height: shapeHeight,
        colorHex: shapeColor,
        filled: shapeStyle === 'highlight',
        opacity: shapeStyle === 'highlight' ? 0.35 : 1,
      },
    ]);
  };

  const handleImagePick = (picked: File | undefined) => {
    if (!picked) return;
    setImgError(null);
    const lower = picked.name.toLowerCase();
    const valid =
      picked.type === 'image/png' ||
      picked.type === 'image/jpeg' ||
      lower.endsWith('.png') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg');

    if (!valid) {
      setImgError('Select a PNG or JPG image.');
      return;
    }

    const previewUrl = URL.createObjectURL(picked);
    const img = new Image();
    img.onload = () => {
      const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
      const targetW = Math.max(20, imgWidth);
      const targetH = Math.round(targetW * aspect);
      onOperationsChange([
        ...operations,
        {
          id: `img-${Date.now()}`,
          kind: 'image',
          pageNumber: activePage,
          file: picked,
          previewUrl,
          x: posX,
          y: posY,
          width: targetW,
          height: targetH,
        },
      ]);
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      setImgError('Could not decode the selected image.');
    };
    img.src = previewUrl;
  };

  const removeOperation = (id: string) => {
    const target = operations.find((op) => op.id === id);
    if (target?.kind === 'image') {
      URL.revokeObjectURL(target.previewUrl);
    }
    onOperationsChange(operations.filter((op) => op.id !== id));
  };

  const pageOps = operations.filter((op) => op.pageNumber === activePage);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs text-slate-700">
        <strong className="text-slate-900">Basic PDF Editor:</strong> Add text, highlights,
        rectangles, and images as overlays. Click anywhere on the page preview below to set the
        placement coordinates ({posX} pt, {posY} pt).
      </div>

      {/* Page Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="editor-page-select" className="text-sm font-semibold text-slate-900">
            Editing page:
          </label>
          <select
            id="editor-page-select"
            value={activePage}
            onChange={(e) => setActivePage(Number(e.target.value))}
            className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
              <option key={p} value={p}>
                Page {p} of {pageCount}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Placement: X = {posX} pt, Y = {posY} pt
        </span>
      </div>

      {/* Editor Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('text')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
            tab === 'text'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Type className="h-3.5 w-3.5" aria-hidden="true" />
          Add Text
        </button>
        <button
          type="button"
          onClick={() => setTab('rect')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
            tab === 'rect'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Square className="h-3.5 w-3.5" aria-hidden="true" />
          Highlight / Rectangle
        </button>
        <button
          type="button"
          onClick={() => setTab('image')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
            tab === 'image'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Image
        </button>
      </div>

      {/* Tab Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        {tab === 'text' && (
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="edit-text-val" className="block text-xs font-medium text-slate-700">
                Text
              </label>
              <input
                id="edit-text-val"
                type="text"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-text-size" className="block text-xs font-medium text-slate-700">
                Size (pt)
              </label>
              <input
                id="edit-text-size"
                type="number"
                min={8}
                max={72}
                value={textSize}
                onChange={(e) => setTextSize(Number(e.target.value) || 14)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-text-color" className="block text-xs font-medium text-slate-700">
                Color
              </label>
              <input
                id="edit-text-color"
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-slate-300 p-1"
              />
            </div>
            <div className="sm:col-span-4">
              <Button type="button" size="sm" onClick={addTextOp} disabled={!textValue.trim()}>
                Add Text to Page {activePage}
              </Button>
            </div>
          </div>
        )}

        {tab === 'rect' && (
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <span className="block text-xs font-medium text-slate-700">Style</span>
              <select
                value={shapeStyle}
                onChange={(e) => setShapeStyle(e.target.value as 'highlight' | 'outline')}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
              >
                <option value="highlight">Highlight (Filled)</option>
                <option value="outline">Rectangle (Outline)</option>
              </select>
            </div>
            <div>
              <label htmlFor="shape-w" className="block text-xs font-medium text-slate-700">
                Width (pt)
              </label>
              <input
                id="shape-w"
                type="number"
                min={10}
                max={550}
                value={shapeWidth}
                onChange={(e) => setShapeWidth(Number(e.target.value) || 100)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="shape-h" className="block text-xs font-medium text-slate-700">
                Height (pt)
              </label>
              <input
                id="shape-h"
                type="number"
                min={8}
                max={750}
                value={shapeHeight}
                onChange={(e) => setShapeHeight(Number(e.target.value) || 24)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="shape-color" className="block text-xs font-medium text-slate-700">
                Color
              </label>
              <input
                id="shape-color"
                type="color"
                value={shapeColor}
                onChange={(e) => setShapeColor(e.target.value)}
                className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-slate-300 p-1"
              />
            </div>
            <div className="sm:col-span-4">
              <Button type="button" size="sm" onClick={addShapeOp}>
                Add {shapeStyle === 'highlight' ? 'Highlight' : 'Rectangle'} to Page {activePage}
              </Button>
            </div>
          </div>
        )}

        {tab === 'image' && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-img-w" className="block text-xs font-medium text-slate-700">
                  Target width (pt)
                </label>
                <input
                  id="edit-img-w"
                  type="number"
                  min={20}
                  max={500}
                  value={imgWidth}
                  onChange={(e) => setImgWidth(Number(e.target.value) || 120)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="edit-img-file" className="block text-xs font-medium text-slate-700">
                  Choose PNG or JPG
                </label>
                <input
                  id="edit-img-file"
                  type="file"
                  accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                  onChange={(e) => handleImagePick(e.target.files?.[0])}
                  className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>
            </div>
            {imgError && <p className="text-xs font-medium text-rose-600">{imgError}</p>}
          </div>
        )}
      </div>

      {/* Live Page Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Page {activePage} Preview (click anywhere to position next item)</span>
          {isRendering && <span>Rendering preview...</span>}
        </div>
        {previewError ? (
          <p className="text-xs text-rose-600">{previewError}</p>
        ) : (
          <div className="overflow-auto rounded-xl border border-slate-200 bg-slate-200/60 p-3">
            <div
              onClick={handleCanvasClick}
              role="presentation"
              className="relative mx-auto cursor-crosshair bg-white shadow-sm"
              style={{ maxWidth: '520px', aspectRatio: `${pageDims.width} / ${pageDims.height}` }}
            >
              <canvas ref={canvasRef} className="block h-full w-full" />

              {/* Placement crosshair */}
              <div
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-600 bg-blue-600/20"
                style={{
                  left: `${(posX / pageDims.width) * 100}%`,
                  top: `${(posY / pageDims.height) * 100}%`,
                }}
              />

              {/* Overlay previews for current page */}
              {pageOps.map((op) => {
                const left = `${(op.x / pageDims.width) * 100}%`;
                const top = `${(op.y / pageDims.height) * 100}%`;
                if (op.kind === 'text') {
                  return (
                    <span
                      key={op.id}
                      className="pointer-events-none absolute whitespace-nowrap font-sans leading-none"
                      style={{
                        left,
                        top,
                        color: op.colorHex,
                        fontSize: `${Math.max(8, (op.fontSize / pageDims.width) * 520)}px`,
                      }}
                    >
                      {op.text}
                    </span>
                  );
                }
                if (op.kind === 'rect') {
                  return (
                    <div
                      key={op.id}
                      className="pointer-events-none absolute"
                      style={{
                        left,
                        top,
                        width: `${(op.width / pageDims.width) * 100}%`,
                        height: `${(op.height / pageDims.height) * 100}%`,
                        backgroundColor: op.filled ? op.colorHex : 'transparent',
                        opacity: op.filled ? op.opacity : 1,
                        border: op.filled ? 'none' : `2px solid ${op.colorHex}`,
                      }}
                    />
                  );
                }
                return (
                  <img
                    key={op.id}
                    src={op.previewUrl}
                    alt=""
                    className="pointer-events-none absolute object-contain"
                    style={{
                      left,
                      top,
                      width: `${(op.width / pageDims.width) * 100}%`,
                      height: `${(op.height / pageDims.height) * 100}%`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Applied Operations List */}
      {operations.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700">
            Queued edits ({operations.length})
          </div>
          <ul className="divide-y divide-slate-100 text-xs">
            {operations.map((op) => (
              <li key={op.id} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-slate-700">
                  <strong>Page {op.pageNumber}:</strong>{' '}
                  {op.kind === 'text'
                    ? `Text "${op.text}" (${op.fontSize}pt)`
                    : op.kind === 'rect'
                      ? `${op.filled ? 'Highlight' : 'Rectangle'} (${op.width}×${op.height}pt)`
                      : `Image "${op.file.name}" (${op.width}×${op.height}pt)`}
                </span>
                <button
                  type="button"
                  onClick={() => removeOperation(op.id)}
                  aria-label="Remove edit"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
