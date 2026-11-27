import { useEffect, useRef, useState, type DragEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import { SeoHead } from '../../components/seo/SeoHead';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { EditorCanvas } from './components/EditorCanvas';
import { EditorToolbar } from './components/EditorToolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { ThumbnailSidebar } from './components/ThumbnailSidebar';
import styles from './PdfEditor.module.css';
import {
  loadPdfForEditor,
  ocrPageToEditableBlocks,
} from './services/pdfEditorEngine';
import { exportEditedPdf } from './services/pdfEditorExporter';
import { useEditorHistory } from './state/useEditorHistory';
import type {
  AddedImageElement,
  EditorOverlayElement,
  EditorToolId,
  PageMeta,
  SelectionTarget,
} from './types';

function downloadPdf(bytes: Uint8Array, originalName: string): void {
  const dot = originalName.lastIndexOf('.');
  const base = dot > 0 ? originalName.slice(0, dot) : originalName;
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${base}-edited.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PdfEditorPage() {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageMeta[]>([]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [activeTool, setActiveTool] = useState<EditorToolId>('edit-text');
  const [selection, setSelection] = useState<SelectionTarget>(null);

  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isOcrRunning, setIsOcrRunning] = useState(false);
  const [isScannedPdf, setIsScannedPdf] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const { snapshot, canUndo, canRedo, reset, commit, undo, redo } = useEditorHistory();

  // Revoke any added image preview URLs on unmount
  const elementsRef = useRef<EditorOverlayElement[]>([]);
  elementsRef.current = snapshot.elements;
  useEffect(() => {
    return () => {
      for (const el of elementsRef.current) {
        if (el.kind === 'image') URL.revokeObjectURL(el.previewUrl);
      }
    };
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+Z, Ctrl/Cmd+Y, Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selection?.type === 'element'
      ) {
        e.preventDefault();
        const delId = selection.id;
        commit((prev) => ({
          ...prev,
          elements: prev.elements.filter((el) => el.id !== delId),
        }));
        setSelection(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, selection, commit]);

  const handlePdfSelect = async (picked: File | undefined) => {
    if (pdfInputRef.current) pdfInputRef.current.value = '';
    if (!picked) return;

    setErrorMsg(null);
    setStatusMsg(null);

    if (!picked.name.toLowerCase().endsWith('.pdf') && picked.type !== 'application/pdf') {
      setErrorMsg(`"${picked.name}" is not a PDF file.`);
      return;
    }
    if (picked.size === 0) {
      setErrorMsg(`"${picked.name}" is empty (0 B) and cannot be edited.`);
      return;
    }
    if (picked.size > 100 * 1024 * 1024) {
      setErrorMsg(`"${picked.name}" exceeds the 100 MB browser editor limit.`);
      return;
    }

    setIsLoadingPdf(true);
    try {
      const loaded = await loadPdfForEditor(picked);
      setFile(picked);
      setPages(loaded.pages);
      setActivePageIndex(0);
      setSelection(null);
      setIsScannedPdf(loaded.isScanned);
      reset({
        textBlocks: loaded.textBlocks,
        elements: [],
        pageOrder: loaded.pages.map((p) => p.pageNumber),
      });
      if (loaded.isScanned) {
        setStatusMsg(
          'This PDF appears to be scanned (no selectable text layer). Click "OCR Page" in the top bar to recognize text for editing, or add new text/annotations.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not open this PDF. Ensure it is valid and not password-protected.'
      );
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const handleImageInsert = (picked: File | undefined) => {
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (!picked || snapshot.pageOrder.length === 0) return;

    const lower = picked.name.toLowerCase();
    const valid =
      picked.type === 'image/png' ||
      picked.type === 'image/jpeg' ||
      lower.endsWith('.png') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg');
    if (!valid) {
      setErrorMsg('Only PNG and JPG images can be inserted.');
      return;
    }

    const previewUrl = URL.createObjectURL(picked);
    const img = new Image();
    img.onload = () => {
      const targetPage = snapshot.pageOrder[activePageIndex];
      const maxW = 180;
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      const newImg: AddedImageElement = {
        id: `img-${Date.now()}`,
        kind: 'image',
        pageNumber: targetPage,
        file: picked,
        previewUrl,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        x: 60,
        y: 60,
        width: Math.round(img.naturalWidth * scale),
        height: Math.round(img.naturalHeight * scale),
      };
      commit((prev) => ({ ...prev, elements: [...prev.elements, newImg] }));
      setSelection({ type: 'element', id: newImg.id });
      setActiveTool('select');
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      setErrorMsg('Could not decode the selected image.');
    };
    img.src = previewUrl;
  };

  const handleRunOcrOnCurrentPage = async () => {
    if (!file || snapshot.pageOrder.length === 0) return;
    const pageNum = snapshot.pageOrder[activePageIndex];
    setIsOcrRunning(true);
    setErrorMsg(null);
    try {
      const blocks = await ocrPageToEditableBlocks(file, pageNum);
      if (blocks.length === 0) {
        setStatusMsg(`No English text was recognized on page ${activePageIndex + 1}.`);
      } else {
        commit((prev) => ({
          ...prev,
          textBlocks: [...prev.textBlocks, ...blocks],
        }));
        setStatusMsg(
          `Recognized ${blocks.length} editable text line(s) on page ${activePageIndex + 1}.`
        );
      }
    } catch {
      setErrorMsg('OCR failed on this page.');
    } finally {
      setIsOcrRunning(false);
    }
  };

  const handleExport = async () => {
    if (!file) return;
    setIsExporting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const result = await exportEditedPdf(file, snapshot);
      downloadPdf(result.bytes, file.name);
      const notes = [
        `Exported edited PDF (${snapshot.pageOrder.length} page${
          snapshot.pageOrder.length === 1 ? '' : 's'
        }, ${result.replacedCount} replaced text block${result.replacedCount === 1 ? '' : 's'}).`,
      ];
      if (result.overflowWarnings.length > 0) {
        notes.push(result.overflowWarnings[0]);
      }
      setStatusMsg(notes.join(' '));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to export edited PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const currentOrigPageNum = snapshot.pageOrder[activePageIndex];
  const activePageMeta = pages.find((p) => p.pageNumber === currentOrigPageNum) ?? null;

  const selectedTextBlock =
    selection?.type === 'text-block'
      ? snapshot.textBlocks.find((b) => b.id === selection.id) ?? null
      : null;

  const selectedElement =
    selection?.type === 'element'
      ? snapshot.elements.find((el) => el.id === selection.id) ?? null
      : null;

  return (
    <>
      <SeoHead
        title="PDF Editor Online — Edit Existing PDF Text, Images & Annotations"
        description="Edit existing PDF text, add new text, insert images, highlight, draw, and export PDFs privately in your browser with DocuSmart."
        canonicalPath="/pdf-editor"
      />

      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => void handlePdfSelect(e.target.files?.[0])}
        className="sr-only"
        aria-label="Upload PDF to edit"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        onChange={(e) => handleImageInsert(e.target.files?.[0])}
        className="sr-only"
        aria-label="Insert image into PDF"
      />

      <div className={styles.editorShell}>
        <EditorToolbar
          fileName={file?.name ?? null}
          activeTool={activeTool}
          onToolChange={setActiveTool}
          onImagePickClick={() => imageInputRef.current?.click()}
          zoom={zoom}
          onZoomOut={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
          onZoomIn={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          isExporting={isExporting}
          onExport={() => void handleExport()}
          onNewFile={() => pdfInputRef.current?.click()}
          showOcrButton={isScannedPdf}
          isOcrRunning={isOcrRunning}
          onRunOcr={() => void handleRunOcrOnCurrentPage()}
        />

        {errorMsg && (
          <div className="px-4 pt-3">
            <Alert variant="error" onDismiss={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          </div>
        )}

        {statusMsg && (
          <div className="px-4 pt-3">
            <Alert variant="info" onDismiss={() => setStatusMsg(null)}>
              {statusMsg}
            </Alert>
          </div>
        )}

        {!file || !activePageMeta ? (
          <div className="mx-auto my-12 w-full max-w-2xl px-4">
            <div
              onDragOver={(e: DragEvent<HTMLDivElement>) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e: DragEvent<HTMLDivElement>) => {
                e.preventDefault();
                setIsDraggingFile(false);
                void handlePdfSelect(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-2xl border-2 border-dashed bg-white p-10 text-center shadow-xs transition ${
                isDraggingFile ? 'border-blue-600 bg-blue-50/50' : 'border-slate-300'
              }`}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <UploadCloud className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
                DocuSmart PDF Editor
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Upload a PDF to edit existing text, add new text, insert images, annotate, and
                export — 100% locally in your browser.
              </p>
              <div className="mt-6">
                <Button
                  type="button"
                  size="lg"
                  isLoading={isLoadingPdf}
                  onClick={() => pdfInputRef.current?.click()}
                >
                  Select PDF to Edit
                </Button>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                Supports unencrypted PDFs up to 100 MB. Scanned PDFs support English OCR.
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.workspaceGrid}>
            <ThumbnailSidebar
              pages={pages}
              pageOrder={snapshot.pageOrder}
              activePageIndex={activePageIndex}
              onSelectPageIndex={(idx) => {
                setActivePageIndex(idx);
                setSelection(null);
              }}
              onDuplicatePage={(idx) => {
                commit((prev) => {
                  const nextOrder = [...prev.pageOrder];
                  nextOrder.splice(idx + 1, 0, prev.pageOrder[idx]);
                  return { ...prev, pageOrder: nextOrder };
                });
              }}
              onDeletePage={(idx) => {
                if (snapshot.pageOrder.length <= 1) return;
                commit((prev) => ({
                  ...prev,
                  pageOrder: prev.pageOrder.filter((_, i) => i !== idx),
                }));
                setActivePageIndex((curr) => Math.max(0, Math.min(curr, snapshot.pageOrder.length - 2)));
              }}
            />

            <EditorCanvas
              file={file}
              pageMeta={activePageMeta}
              zoom={zoom}
              activeTool={activeTool}
              textBlocks={snapshot.textBlocks}
              elements={snapshot.elements}
              selection={selection}
              onSelect={setSelection}
              onUpdateTextBlock={(id, patch) =>
                commit((prev) => ({
                  ...prev,
                  textBlocks: prev.textBlocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
                }))
              }
              onAddElement={(el) =>
                commit((prev) => ({
                  ...prev,
                  elements: [...prev.elements, el],
                }))
              }
              onUpdateElement={(id, patch) =>
                commit((prev) => ({
                  ...prev,
                  elements: prev.elements.map((el) =>
                    el.id === id ? ({ ...el, ...patch } as EditorOverlayElement) : el
                  ),
                }))
              }
              onToolChange={setActiveTool}
            />

            <PropertiesPanel
              selection={selection}
              selectedTextBlock={selectedTextBlock}
              selectedElement={selectedElement}
              onUpdateTextBlock={(id, patch) =>
                commit((prev) => ({
                  ...prev,
                  textBlocks: prev.textBlocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
                }))
              }
              onResetTextBlock={(id) =>
                commit((prev) => ({
                  ...prev,
                  textBlocks: prev.textBlocks.map((b) =>
                    b.id === id ? { ...b, text: b.originalText, edited: false } : b
                  ),
                }))
              }
              onUpdateElement={(id, patch) =>
                commit((prev) => ({
                  ...prev,
                  elements: prev.elements.map((el) =>
                    el.id === id ? ({ ...el, ...patch } as EditorOverlayElement) : el
                  ),
                }))
              }
              onDeleteElement={(id) => {
                commit((prev) => ({
                  ...prev,
                  elements: prev.elements.filter((el) => el.id !== id),
                }));
                setSelection(null);
              }}
            />
          </div>
        )}
      </div>
    </>
  );
}
