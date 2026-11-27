import { useEffect, useRef, useState, type PointerEvent } from 'react';
import styles from '../PdfEditor.module.css';
import { renderEditorPageToCanvas } from '../services/pdfEditorEngine';
import type {
  AddedImageElement,
  AddedTextElement,
  AnnotationShapeKind,
  EditorOverlayElement,
  EditorToolId,
  ExtractedTextBlock,
  PageMeta,
  SelectionTarget,
} from '../types';

interface EditorCanvasProps {
  file: File;
  pageMeta: PageMeta;
  zoom: number;
  activeTool: EditorToolId;
  textBlocks: ExtractedTextBlock[];
  elements: EditorOverlayElement[];
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onUpdateTextBlock: (id: string, patch: Partial<ExtractedTextBlock>) => void;
  onAddElement: (el: EditorOverlayElement) => void;
  onUpdateElement: (id: string, patch: Partial<EditorOverlayElement>) => void;
  onToolChange: (tool: EditorToolId) => void;
}

type DragInteraction =
  | {
      mode: 'move';
      id: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
    }
  | {
      mode: 'resize';
      id: string;
      startX: number;
      startY: number;
      origW: number;
      origH: number;
      keepAspect: boolean;
      aspectRatio: number;
    }
  | {
      mode: 'draw-shape';
      kind: AnnotationShapeKind;
      startX: number;
      startY: number;
      currX: number;
      currY: number;
    }
  | {
      mode: 'draw-freehand';
      points: { x: number; y: number }[];
    };

function mapCssFont(family: string): string {
  if (family === 'Times New Roman') return '"Times New Roman", Times, serif';
  if (family === 'Courier New') return '"Courier New", Courier, monospace';
  return 'Helvetica, Arial, sans-serif';
}

export function EditorCanvas({
  file,
  pageMeta,
  zoom,
  activeTool,
  textBlocks,
  elements,
  selection,
  onSelect,
  onUpdateTextBlock,
  onAddElement,
  onUpdateElement,
  onToolChange,
}: EditorCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragInteraction | null>(null);

  useEffect(() => {
    setEditingId(null);
  }, [pageMeta.pageNumber, file]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setRendering(true);
    renderEditorPageToCanvas(file, pageMeta.pageNumber, canvas, zoom)
      .catch(() => {
        // Handled by parent load errors
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [file, pageMeta.pageNumber, zoom]);

  const toPdfPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(pageMeta.widthPt, (clientX - rect.left) / zoom)),
      y: Math.max(0, Math.min(pageMeta.heightPt, (clientY - rect.top) / zoom)),
    };
  };

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== stageRef.current && e.target !== canvasRef.current) return;

    const pt = toPdfPoint(e.clientX, e.clientY);
    setEditingId(null);

    if (activeTool === 'select' || activeTool === 'edit-text') {
      onSelect(null);
      return;
    }

    if (activeTool === 'add-text') {
      const newText: AddedTextElement = {
        id: `txt-${Date.now()}`,
        kind: 'text',
        pageNumber: pageMeta.pageNumber,
        text: 'New text',
        x: pt.x,
        y: pt.y,
        width: 160,
        height: 24,
        fontSize: 14,
        fontFamily: 'Helvetica',
        isBold: false,
        isItalic: false,
        isUnderline: false,
        colorHex: '#0f172a',
        alignment: 'left',
      };
      onAddElement(newText);
      onSelect({ type: 'element', id: newText.id });
      setEditingId(newText.id);
      onToolChange('select');
      return;
    }

    if (activeTool === 'freehand') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({ mode: 'draw-freehand', points: [pt] });
      return;
    }

    if (
      activeTool === 'highlight' ||
      activeTool === 'underline' ||
      activeTool === 'strikethrough' ||
      activeTool === 'rectangle' ||
      activeTool === 'circle' ||
      activeTool === 'line' ||
      activeTool === 'whiteout'
    ) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({
        mode: 'draw-shape',
        kind: activeTool,
        startX: pt.x,
        startY: pt.y,
        currX: pt.x,
        currY: pt.y,
      });
    }
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const pt = toPdfPoint(e.clientX, e.clientY);

    if (drag.mode === 'move') {
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      onUpdateElement(drag.id, {
        x: Math.max(0, drag.origX + dx),
        y: Math.max(0, drag.origY + dy),
      });
    } else if (drag.mode === 'resize') {
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      const nextW = Math.max(16, drag.origW + dx);
      const nextH = drag.keepAspect
        ? Math.max(16, Math.round(nextW / drag.aspectRatio))
        : Math.max(12, drag.origH + dy);
      onUpdateElement(drag.id, { width: nextW, height: nextH });
    } else if (drag.mode === 'draw-shape') {
      setDrag({ ...drag, currX: pt.x, currY: pt.y });
    } else if (drag.mode === 'draw-freehand') {
      setDrag({ ...drag, points: [...drag.points, pt] });
    }
  };

  const handleStagePointerUp = () => {
    if (!drag) return;

    if (drag.mode === 'draw-shape') {
      const x = Math.min(drag.startX, drag.currX);
      const y = Math.min(drag.startY, drag.currY);
      const width = Math.max(12, Math.abs(drag.currX - drag.startX));
      const height = Math.max(
        drag.kind === 'underline' || drag.kind === 'strikethrough' ? 14 : 12,
        Math.abs(drag.currY - drag.startY)
      );

      const defaultColors: Record<AnnotationShapeKind, string> = {
        highlight: '#facc15',
        underline: '#2563eb',
        strikethrough: '#dc2626',
        rectangle: '#2563eb',
        circle: '#2563eb',
        line: '#0f172a',
        whiteout: '#ffffff',
      };

      const shapeId = `shp-${Date.now()}`;
      onAddElement({
        id: shapeId,
        kind: drag.kind,
        pageNumber: pageMeta.pageNumber,
        x,
        y,
        width,
        height,
        colorHex: defaultColors[drag.kind],
        opacity: drag.kind === 'highlight' ? 0.35 : 1,
        strokeWidth: 2,
      });
      onSelect({ type: 'element', id: shapeId });
      onToolChange('select');
    } else if (drag.mode === 'draw-freehand' && drag.points.length >= 2) {
      const freeId = `ink-${Date.now()}`;
      onAddElement({
        id: freeId,
        kind: 'freehand',
        pageNumber: pageMeta.pageNumber,
        points: drag.points,
        colorHex: '#0f172a',
        strokeWidth: 2,
      });
      onSelect({ type: 'element', id: freeId });
    }

    setDrag(null);
  };

  const pageBlocks = textBlocks.filter((b) => b.pageNumber === pageMeta.pageNumber);
  const pageElements = elements.filter((el) => el.pageNumber === pageMeta.pageNumber);

  const stageWidth = Math.round(pageMeta.widthPt * zoom);
  const stageHeight = Math.round(pageMeta.heightPt * zoom);

  return (
    <div className={styles.canvasViewport}>
      {rendering && (
        <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-xs">
          Rendering page {pageMeta.pageNumber}...
        </span>
      )}

      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
        className={`${styles.pageStage} ${
          activeTool === 'select' ? 'cursor-default' : 'cursor-crosshair'
        }`}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Existing PDF Text Blocks */}
        {pageBlocks.map((block) => {
          const isSelected =
            selection?.type === 'text-block' && selection.id === block.id;
          const isInlineEditing = editingId === block.id;

          return (
            <div
              key={block.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelect({ type: 'text-block', id: block.id });
                if (activeTool === 'edit-text') {
                  setEditingId(block.id);
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onSelect({ type: 'text-block', id: block.id });
                setEditingId(block.id);
              }}
              style={{
                left: `${block.x * zoom}px`,
                top: `${block.y * zoom}px`,
                width: `${Math.max(24, block.width * zoom)}px`,
                minHeight: `${block.height * zoom}px`,
                backgroundColor: block.edited || isInlineEditing ? '#ffffff' : 'transparent',
              }}
              className={`absolute transition-colors ${
                isSelected
                  ? 'z-20 ring-2 ring-blue-600'
                  : activeTool === 'edit-text'
                    ? 'z-10 cursor-text hover:bg-blue-50/40 hover:ring-1 hover:ring-blue-400'
                    : 'z-10 hover:ring-1 hover:ring-blue-300/60'
              }`}
              title="Double-click to edit existing text"
            >
              {isInlineEditing ? (
                <textarea
                  autoFocus
                  value={block.text}
                  onChange={(e) =>
                    onUpdateTextBlock(block.id, {
                      text: e.target.value,
                      edited: true,
                    })
                  }
                  onBlur={() => setEditingId(null)}
                  style={{
                    fontFamily: mapCssFont(block.fontFamily),
                    fontSize: `${block.fontSize * zoom}px`,
                    fontWeight: block.isBold ? 700 : 400,
                    fontStyle: block.isItalic ? 'italic' : 'normal',
                    textDecoration: block.isUnderline ? 'underline' : 'none',
                    color: block.colorHex,
                    textAlign: block.alignment,
                    lineHeight: 1.25,
                  }}
                  className="h-full w-full resize-none bg-white p-0 focus:outline-none"
                />
              ) : block.edited ? (
                <div
                  style={{
                    fontFamily: mapCssFont(block.fontFamily),
                    fontSize: `${block.fontSize * zoom}px`,
                    fontWeight: block.isBold ? 700 : 400,
                    fontStyle: block.isItalic ? 'italic' : 'normal',
                    textDecoration: block.isUnderline ? 'underline' : 'none',
                    color: block.colorHex,
                    textAlign: block.alignment,
                    lineHeight: 1.25,
                  }}
                  className="whitespace-pre-wrap break-words"
                >
                  {block.text}
                </div>
              ) : null}
            </div>
          );
        })}

        {/* Added Overlay Elements */}
        {pageElements.map((el) => {
          const isSelected = selection?.type === 'element' && selection.id === el.id;

          if (el.kind === 'freehand') {
            const pathD = el.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * zoom} ${p.y * zoom}`)
              .join(' ');
            return (
              <svg
                key={el.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect({ type: 'element', id: el.id });
                }}
                className="pointer-events-auto absolute inset-0 z-20 h-full w-full overflow-visible"
              >
                <path
                  d={pathD}
                  fill="none"
                  stroke={el.colorHex}
                  strokeWidth={el.strokeWidth * zoom}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            );
          }

          const startMove = (e: PointerEvent<HTMLDivElement>) => {
            e.stopPropagation();
            onSelect({ type: 'element', id: el.id });
            if (editingId === el.id) return;
            const pt = toPdfPoint(e.clientX, e.clientY);
            setDrag({
              mode: 'move',
              id: el.id,
              startX: pt.x,
              startY: pt.y,
              origX: el.x,
              origY: el.y,
            });
          };

          const startResize = (e: PointerEvent<HTMLDivElement>) => {
            e.stopPropagation();
            const pt = toPdfPoint(e.clientX, e.clientY);
            const isImg = el.kind === 'image';
            setDrag({
              mode: 'resize',
              id: el.id,
              startX: pt.x,
              startY: pt.y,
              origW: el.width,
              origH: el.height,
              keepAspect: isImg,
              aspectRatio: isImg
                ? (el as AddedImageElement).naturalWidth /
                  Math.max(1, (el as AddedImageElement).naturalHeight)
                : 1,
            });
          };

          return (
            <div
              key={el.id}
              onPointerDown={startMove}
              onDoubleClick={(e) => {
                if (el.kind === 'text') {
                  e.stopPropagation();
                  setEditingId(el.id);
                }
              }}
              style={{
                left: `${el.x * zoom}px`,
                top: `${el.y * zoom}px`,
                width: `${el.width * zoom}px`,
                height: `${el.height * zoom}px`,
              }}
              className={`absolute z-30 cursor-move ${
                isSelected ? 'ring-2 ring-blue-600' : 'hover:ring-1 hover:ring-blue-400'
              }`}
            >
              {el.kind === 'text' &&
                (editingId === el.id ? (
                  <textarea
                    autoFocus
                    value={el.text}
                    onChange={(e) => onUpdateElement(el.id, { text: e.target.value })}
                    onBlur={() => setEditingId(null)}
                    style={{
                      fontFamily: mapCssFont(el.fontFamily),
                      fontSize: `${el.fontSize * zoom}px`,
                      fontWeight: el.isBold ? 700 : 400,
                      fontStyle: el.isItalic ? 'italic' : 'normal',
                      textDecoration: el.isUnderline ? 'underline' : 'none',
                      color: el.colorHex,
                      textAlign: el.alignment,
                      lineHeight: 1.25,
                    }}
                    className="h-full w-full resize-none bg-white/90 p-0 focus:outline-none"
                  />
                ) : (
                  <div
                    style={{
                      fontFamily: mapCssFont(el.fontFamily),
                      fontSize: `${el.fontSize * zoom}px`,
                      fontWeight: el.isBold ? 700 : 400,
                      fontStyle: el.isItalic ? 'italic' : 'normal',
                      textDecoration: el.isUnderline ? 'underline' : 'none',
                      color: el.colorHex,
                      textAlign: el.alignment,
                      lineHeight: 1.25,
                    }}
                    className="h-full w-full whitespace-pre-wrap break-words"
                  >
                    {el.text}
                  </div>
                ))}

              {el.kind === 'image' && (
                <img
                  src={el.previewUrl}
                  alt={el.file.name}
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              )}

              {el.kind === 'highlight' && (
                <div
                  className="h-full w-full"
                  style={{ backgroundColor: el.colorHex, opacity: el.opacity }}
                />
              )}

              {el.kind === 'whiteout' && (
                <div className="h-full w-full border border-slate-200 bg-white" />
              )}

              {el.kind === 'rectangle' && (
                <div
                  className="h-full w-full"
                  style={{ border: `${el.strokeWidth}px solid ${el.colorHex}` }}
                />
              )}

              {el.kind === 'circle' && (
                <div
                  className="h-full w-full rounded-full"
                  style={{ border: `${el.strokeWidth}px solid ${el.colorHex}` }}
                />
              )}

              {el.kind === 'underline' && (
                <div
                  className="h-full w-full"
                  style={{ borderBottom: `${Math.max(2, el.strokeWidth)}px solid ${el.colorHex}` }}
                />
              )}

              {el.kind === 'strikethrough' && (
                <div className="flex h-full w-full items-center">
                  <div
                    className="w-full"
                    style={{ height: `${Math.max(2, el.strokeWidth)}px`, backgroundColor: el.colorHex }}
                  />
                </div>
              )}

              {el.kind === 'line' && (
                <svg className="h-full w-full overflow-visible">
                  <line
                    x1={0}
                    y1={0}
                    x2={el.width * zoom}
                    y2={el.height * zoom}
                    stroke={el.colorHex}
                    strokeWidth={el.strokeWidth}
                  />
                </svg>
              )}

              {/* Resize handle */}
              {isSelected && (
                <div
                  onPointerDown={startResize}
                  title="Drag to resize"
                  className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-sm border border-white bg-blue-600 shadow"
                />
              )}
            </div>
          );
        })}

        {/* Live Shape Draw Preview */}
        {drag?.mode === 'draw-shape' && (
          <div
            style={{
              left: `${Math.min(drag.startX, drag.currX) * zoom}px`,
              top: `${Math.min(drag.startY, drag.currY) * zoom}px`,
              width: `${Math.abs(drag.currX - drag.startX) * zoom}px`,
              height: `${Math.abs(drag.currY - drag.startY) * zoom}px`,
            }}
            className="pointer-events-none absolute z-40 border-2 border-dashed border-blue-600 bg-blue-500/10"
          />
        )}

        {/* Live Freehand Preview */}
        {drag?.mode === 'draw-freehand' && drag.points.length >= 2 && (
          <svg className="pointer-events-none absolute inset-0 z-40 h-full w-full">
            <path
              d={drag.points
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * zoom} ${p.y * zoom}`)
                .join(' ')}
              fill="none"
              stroke="#0f172a"
              strokeWidth={2 * zoom}
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
