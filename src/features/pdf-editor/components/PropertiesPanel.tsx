import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  RotateCcw,
  Trash2,
  Underline,
} from 'lucide-react';
import styles from '../PdfEditor.module.css';
import type {
  EditorFontFamily,
  EditorOverlayElement,
  EditorTextAlign,
  ExtractedTextBlock,
  SelectionTarget,
} from '../types';

interface PropertiesPanelProps {
  selection: SelectionTarget;
  selectedTextBlock: ExtractedTextBlock | null;
  selectedElement: EditorOverlayElement | null;
  onUpdateTextBlock: (id: string, patch: Partial<ExtractedTextBlock>) => void;
  onResetTextBlock: (id: string) => void;
  onUpdateElement: (id: string, patch: Partial<EditorOverlayElement>) => void;
  onDeleteElement: (id: string) => void;
}

export function PropertiesPanel({
  selection,
  selectedTextBlock,
  selectedElement,
  onUpdateTextBlock,
  onResetTextBlock,
  onUpdateElement,
  onDeleteElement,
}: PropertiesPanelProps) {
  const isTextTarget =
    selectedTextBlock !== null || (selectedElement && selectedElement.kind === 'text');

  const textProps = selectedTextBlock ?? (selectedElement?.kind === 'text' ? selectedElement : null);

  const patchText = (patch: Partial<ExtractedTextBlock>) => {
    if (selectedTextBlock) {
      onUpdateTextBlock(selectedTextBlock.id, { ...patch, edited: true });
    } else if (selectedElement?.kind === 'text') {
      onUpdateElement(selectedElement.id, patch);
    }
  };

  return (
    <aside className={styles.propertiesPanel} aria-label="Object properties">
      <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Properties
      </div>

      {!selection && (
        <div className="space-y-4 p-4 text-xs leading-relaxed text-slate-600">
          <p className="font-semibold text-slate-800">No object selected</p>
          <p>
            Select <strong>Edit Text</strong> and click any existing PDF text block to modify it
            directly, or choose a tool from the top bar to add text, images, or annotations.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
            <p className="font-semibold text-slate-700">Shortcuts</p>
            <p>Ctrl/Cmd + Z — Undo</p>
            <p>Ctrl/Cmd + Y — Redo</p>
            <p>Delete — Remove selected item</p>
          </div>
        </div>
      )}

      {isTextTarget && textProps && (
        <div className="space-y-4 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">
              {selectedTextBlock ? 'Existing PDF Text' : 'Added Text'}
            </span>
            {selectedTextBlock?.edited && (
              <button
                type="button"
                onClick={() => onResetTextBlock(selectedTextBlock.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Revert
              </button>
            )}
          </div>

          <div>
            <label htmlFor="prop-font" className="block text-xs font-medium text-slate-700">
              Font family
            </label>
            <select
              id="prop-font"
              value={textProps.fontFamily}
              onChange={(e) => patchText({ fontFamily: e.target.value as EditorFontFamily })}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="Helvetica">Helvetica (Sans)</option>
              <option value="Times New Roman">Times New Roman (Serif)</option>
              <option value="Courier New">Courier New (Mono)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="prop-size" className="block text-xs font-medium text-slate-700">
                Size (pt)
              </label>
              <input
                id="prop-size"
                type="number"
                min={6}
                max={96}
                value={Math.round(textProps.fontSize)}
                onChange={(e) => patchText({ fontSize: Number(e.target.value) || 12 })}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
              />
            </div>

            <div>
              <label htmlFor="prop-color" className="block text-xs font-medium text-slate-700">
                Color
              </label>
              <input
                id="prop-color"
                type="color"
                value={textProps.colorHex}
                onChange={(e) => patchText({ colorHex: e.target.value })}
                className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-slate-300 p-1"
              />
            </div>
          </div>

          {/* Style & Alignment */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => patchText({ isBold: !textProps.isBold })}
              aria-pressed={textProps.isBold}
              aria-label="Bold"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs ${
                textProps.isBold
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bold className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => patchText({ isItalic: !textProps.isItalic })}
              aria-pressed={textProps.isItalic}
              aria-label="Italic"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs ${
                textProps.isItalic
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Italic className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => patchText({ isUnderline: !textProps.isUnderline })}
              aria-pressed={textProps.isUnderline}
              aria-label="Underline"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs ${
                textProps.isUnderline
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Underline className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span className="mx-0.5 h-5 w-px bg-slate-200" aria-hidden="true" />

            {(
              [
                { id: 'left', icon: AlignLeft },
                { id: 'center', icon: AlignCenter },
                { id: 'right', icon: AlignRight },
              ] as { id: EditorTextAlign; icon: typeof AlignLeft }[]
            ).map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => patchText({ alignment: id })}
                aria-pressed={textProps.alignment === id}
                aria-label={`Align ${id}`}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs ${
                  textProps.alignment === id
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="prop-x" className="block text-xs font-medium text-slate-700">
                X (pt)
              </label>
              <input
                id="prop-x"
                type="number"
                value={Math.round(textProps.x)}
                onChange={(e) => patchText({ x: Number(e.target.value) || 0 })}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="prop-y" className="block text-xs font-medium text-slate-700">
                Y (pt)
              </label>
              <input
                id="prop-y"
                type="number"
                value={Math.round(textProps.y)}
                onChange={(e) => patchText({ y: Number(e.target.value) || 0 })}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="prop-w" className="block text-xs font-medium text-slate-700">
                Width (pt)
              </label>
              <input
                id="prop-w"
                type="number"
                min={20}
                value={Math.round(textProps.width)}
                onChange={(e) => patchText({ width: Math.max(20, Number(e.target.value) || 60) })}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
              />
            </div>
          </div>

          {selectedElement?.kind === 'text' && (
            <button
              type="button"
              onClick={() => onDeleteElement(selectedElement.id)}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete Text
            </button>
          )}
        </div>
      )}

      {selectedElement && selectedElement.kind !== 'text' && (
        <div className="space-y-4 p-4">
          <span className="block text-xs font-semibold capitalize text-slate-900">
            {selectedElement.kind} Properties
          </span>

          {selectedElement.kind !== 'image' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="shape-color" className="block text-xs font-medium text-slate-700">
                  Color
                </label>
                <input
                  id="shape-color"
                  type="color"
                  value={selectedElement.colorHex}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, { colorHex: e.target.value })
                  }
                  className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-slate-300 p-1"
                />
              </div>
              <div>
                <label htmlFor="shape-stroke" className="block text-xs font-medium text-slate-700">
                  Stroke (pt)
                </label>
                <input
                  id="shape-stroke"
                  type="number"
                  min={1}
                  max={16}
                  value={selectedElement.strokeWidth}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      strokeWidth: Math.max(1, Number(e.target.value) || 2),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                />
              </div>
            </div>
          )}

          {selectedElement.kind !== 'freehand' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="obj-x" className="block text-xs font-medium text-slate-700">
                  X (pt)
                </label>
                <input
                  id="obj-x"
                  type="number"
                  value={Math.round(selectedElement.x)}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, { x: Number(e.target.value) || 0 })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="obj-y" className="block text-xs font-medium text-slate-700">
                  Y (pt)
                </label>
                <input
                  id="obj-y"
                  type="number"
                  value={Math.round(selectedElement.y)}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, { y: Number(e.target.value) || 0 })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="obj-w" className="block text-xs font-medium text-slate-700">
                  Width (pt)
                </label>
                <input
                  id="obj-w"
                  type="number"
                  min={8}
                  value={Math.round(selectedElement.width)}
                  onChange={(e) => {
                    const nextW = Math.max(8, Number(e.target.value) || 20);
                    if (selectedElement.kind === 'image') {
                      const aspect =
                        selectedElement.naturalHeight /
                        Math.max(1, selectedElement.naturalWidth);
                      onUpdateElement(selectedElement.id, {
                        width: nextW,
                        height: Math.round(nextW * aspect),
                      });
                    } else {
                      onUpdateElement(selectedElement.id, { width: nextW });
                    }
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="obj-h" className="block text-xs font-medium text-slate-700">
                  Height (pt)
                </label>
                <input
                  id="obj-h"
                  type="number"
                  min={8}
                  value={Math.round(selectedElement.height)}
                  onChange={(e) => {
                    const nextH = Math.max(8, Number(e.target.value) || 20);
                    if (selectedElement.kind === 'image') {
                      const aspect =
                        selectedElement.naturalWidth /
                        Math.max(1, selectedElement.naturalHeight);
                      onUpdateElement(selectedElement.id, {
                        height: nextH,
                        width: Math.round(nextH * aspect),
                      });
                    } else {
                      onUpdateElement(selectedElement.id, { height: nextH });
                    }
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onDeleteElement(selectedElement.id)}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Object
          </button>
        </div>
      )}
    </aside>
  );
}
