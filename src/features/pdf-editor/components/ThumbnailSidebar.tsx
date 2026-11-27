import { CopyPlus, Trash2 } from 'lucide-react';
import type { PageMeta } from '../types';
import styles from '../PdfEditor.module.css';

interface ThumbnailSidebarProps {
  pages: PageMeta[];
  pageOrder: number[];
  activePageIndex: number;
  onSelectPageIndex: (index: number) => void;
  onDuplicatePage: (index: number) => void;
  onDeletePage: (index: number) => void;
}

export function ThumbnailSidebar({
  pages,
  pageOrder,
  activePageIndex,
  onSelectPageIndex,
  onDuplicatePage,
  onDeletePage,
}: ThumbnailSidebarProps) {
  return (
    <aside className={styles.sidebar} aria-label="Document pages">
      <div className="border-b border-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-600">
        Pages ({pageOrder.length})
      </div>

      <div className="space-y-3 p-3">
        {pageOrder.map((origPageNum, idx) => {
          const meta = pages.find((p) => p.pageNumber === origPageNum);
          const isActive = idx === activePageIndex;

          return (
            <div
              key={`${origPageNum}-${idx}`}
              className={`rounded-xl border p-2 transition ${
                isActive
                  ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectPageIndex(idx)}
                className="block w-full text-left"
              >
                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                  {meta?.thumbnailUrl ? (
                    <img
                      src={meta.thumbnailUrl}
                      alt={`Page ${idx + 1}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="font-display text-sm font-bold text-slate-400">
                      {idx + 1}
                    </span>
                  )}
                </div>
              </button>

              <div className="mt-1.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-medium text-slate-600">
                  Page {idx + 1}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onDuplicatePage(idx)}
                    title="Duplicate page"
                    aria-label={`Duplicate page ${idx + 1}`}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <CopyPlus className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePage(idx)}
                    disabled={pageOrder.length <= 1}
                    title="Delete page"
                    aria-label={`Delete page ${idx + 1}`}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
