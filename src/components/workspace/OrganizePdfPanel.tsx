import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Trash2 } from 'lucide-react';
import { readFileAsUint8Array } from '../../services/pdf/pdfClient';

export interface OrganizedPageItem {
  id: string;
  originalPage: number;
  thumbnailUrl?: string;
}

interface OrganizePdfPanelProps {
  file: File;
  pageCount: number;
  pages: OrganizedPageItem[];
  onPagesChange: (pages: OrganizedPageItem[]) => void;
}

export function OrganizePdfPanel({
  file,
  pageCount,
  pages,
  onPagesChange,
}: OrganizePdfPanelProps) {
  const [rendering, setRendering] = useState(false);

  // Initialize page items and render thumbnails sequentially via PDF.js
  useEffect(() => {
    let cancelled = false;
    const initial: OrganizedPageItem[] = Array.from({ length: pageCount }, (_, i) => ({
      id: `p-${i + 1}`,
      originalPage: i + 1,
    }));
    onPagesChange(initial);

    const renderThumbnails = async () => {
      setRendering(true);
      try {
        const [{ getDocument }, { ensurePdfJsWorker }] = await Promise.all([
          import('pdfjs-dist'),
          import('../../services/pdf/pdfWorker'),
        ]);
        ensurePdfJsWorker();

        const bytes = await readFileAsUint8Array(file);
        const doc = await getDocument({ data: bytes }).promise;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        try {
          if (!ctx) return;
          const maxThumbs = Math.min(doc.numPages, 40);
          const thumbUrls: Record<number, string> = {};

          for (let p = 1; p <= maxThumbs; p++) {
            if (cancelled) return;
            const page = await doc.getPage(p);
            const viewport = page.getViewport({ scale: 0.35 });
            canvas.width = Math.max(1, Math.floor(viewport.width));
            canvas.height = Math.max(1, Math.floor(viewport.height));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            thumbUrls[p] = canvas.toDataURL('image/jpeg', 0.75);
            page.cleanup();
          }

          if (!cancelled) {
            onPagesChange(
              initial.map((item) => ({
                ...item,
                thumbnailUrl: thumbUrls[item.originalPage],
              }))
            );
          }
        } finally {
          canvas.width = 0;
          canvas.height = 0;
          await doc.destroy();
        }
      } catch {
        // Fallback to numbered cards if thumbnail rendering fails
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void renderThumbnails();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, pageCount]);

  const movePage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onPagesChange(next);
  };

  const removePage = (index: number) => {
    if (pages.length <= 1) return;
    onPagesChange(pages.filter((_, i) => i !== index));
  };

  const resetOrder = () => {
    onPagesChange(
      Array.from({ length: pageCount }, (_, i) => ({
        id: `p-${i + 1}`,
        originalPage: i + 1,
        thumbnailUrl: pages.find((p) => p.originalPage === i + 1)?.thumbnailUrl,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          {rendering
            ? 'Rendering page previews...'
            : `Showing ${pages.length} of ${pageCount} pages. Reorder or remove pages below.`}
        </p>
        <button
          type="button"
          onClick={resetOrder}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset page order
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {pages.map((item, idx) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs"
          >
            <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-slate-100">
              {item.thumbnailUrl ? (
                <img
                  src={item.thumbnailUrl}
                  alt={`Original page ${item.originalPage}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-display text-lg font-bold text-slate-400">
                  {item.originalPage}
                </span>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium text-slate-600">
                Page {item.originalPage}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => movePage(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move page ${item.originalPage} earlier`}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => movePage(idx, 1)}
                  disabled={idx === pages.length - 1}
                  aria-label={`Move page ${item.originalPage} later`}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => removePage(idx)}
                  disabled={pages.length <= 1}
                  aria-label={`Remove page ${item.originalPage}`}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
