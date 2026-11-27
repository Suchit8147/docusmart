import {
  Circle,
  Download,
  Eraser,
  FileStack,
  Highlighter,
  ImagePlus,
  Minus,
  MousePointer2,
  Pencil,
  Plus,
  Redo2,
  ScanText,
  Square,
  Strikethrough,
  TextCursorInput,
  Type,
  Underline,
  Undo2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EditorToolId } from '../types';

interface EditorToolbarProps {
  fileName: string | null;
  activeTool: EditorToolId;
  onToolChange: (tool: EditorToolId) => void;
  onImagePickClick: () => void;
  zoom: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isExporting: boolean;
  onExport: () => void;
  onNewFile: () => void;
  showOcrButton: boolean;
  isOcrRunning: boolean;
  onRunOcr: () => void;
}

const TOOL_BUTTONS: {
  id: EditorToolId;
  label: string;
  icon: typeof MousePointer2;
}[] = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'edit-text', label: 'Edit Text', icon: TextCursorInput },
  { id: 'add-text', label: 'Add Text', icon: Type },
  { id: 'image', label: 'Image', icon: ImagePlus },
  { id: 'highlight', label: 'Highlight', icon: Highlighter },
  { id: 'underline', label: 'Underline', icon: Underline },
  { id: 'strikethrough', label: 'Strike', icon: Strikethrough },
  { id: 'freehand', label: 'Draw', icon: Pencil },
  { id: 'rectangle', label: 'Rect', icon: Square },
  { id: 'circle', label: 'Circle', icon: Circle },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'whiteout', label: 'Whiteout', icon: Eraser },
];

export function EditorToolbar({
  fileName,
  activeTool,
  onToolChange,
  onImagePickClick,
  zoom,
  onZoomOut,
  onZoomIn,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isExporting,
  onExport,
  onNewFile,
  showOcrButton,
  isOcrRunning,
  onRunOcr,
}: EditorToolbarProps) {
  return (
    <div className="border-b border-slate-200 bg-white">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg text-slate-900 hover:opacity-80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <FileStack className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold">DocuSmart</span>
          </Link>
          {fileName && (
            <span className="max-w-[180px] truncate rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 sm:max-w-xs">
              {fileName}
            </span>
          )}
        </div>

        {/* Undo / Redo / Zoom */}
        {fileName && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" aria-hidden="true" />
            </button>

            <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />

            <button
              type="button"
              onClick={onZoomOut}
              disabled={zoom <= 0.5}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[48px] text-center text-xs font-semibold text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={onZoomIn}
              disabled={zoom >= 2.25}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Export & More */}
        {fileName && (
          <div className="flex flex-wrap items-center gap-2">
            {showOcrButton && (
              <button
                type="button"
                onClick={onRunOcr}
                disabled={isOcrRunning}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <ScanText className="h-3.5 w-3.5" aria-hidden="true" />
                {isOcrRunning ? 'Running OCR...' : 'OCR Page'}
              </button>
            )}
            <button
              type="button"
              onClick={onNewFile}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              New PDF
            </button>
            <button
              type="button"
              onClick={onExport}
              disabled={isExporting}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:bg-blue-300"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {isExporting ? 'Exporting...' : 'Download PDF'}
            </button>
          </div>
        )}
      </div>

      {/* Tool Strip */}
      {fileName && (
        <div className="flex items-center gap-1 overflow-x-auto px-4 py-2">
          {TOOL_BUTTONS.map((btn) => {
            const Icon = btn.icon;
            const active = activeTool === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  if (btn.id === 'image') {
                    onImagePickClick();
                  } else {
                    onToolChange(btn.id);
                  }
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
