import {
  CheckCircle2,
  Combine,
  Download,
  FileText,
  Lock,
  Minimize2,
  Scissors,
  ShieldCheck,
} from 'lucide-react';

export function HeroWorkspacePreview() {
  return (
    <div
      className="relative mx-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-5"
      aria-label="DocuSmart PDF workspace preview"
    >
      {/* Window Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
          <span className="ml-2 text-xs font-medium text-slate-500">
            Q4-Project-Proposal.pdf
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Workspace Ready
        </span>
      </div>

      {/* Mini Action Toolbar */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 p-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-blue-600 shadow-xs ring-1 ring-slate-200/70">
          <Combine className="h-3.5 w-3.5" aria-hidden="true" />
          Merge
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600">
          <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
          Split
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600">
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          Compress
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Protect
        </span>
      </div>

      {/* Document Pages Grid */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[1, 2, 3].map((page) => (
          <div
            key={page}
            className={`group rounded-xl border p-3 transition ${
              page === 1
                ? 'border-blue-200 bg-blue-50/40'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <FileText
                className={`h-4 w-4 ${page === 1 ? 'text-blue-600' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              <span className="text-[10px] font-semibold text-slate-400">0{page}</span>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-200/90" />
              <div className="h-1.5 w-4/5 rounded-full bg-slate-200/80" />
              <div className="h-1.5 w-3/5 rounded-full bg-slate-200/70" />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Output Bar */}
      <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>3 pages ready</span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white">
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export PDF
        </span>
      </div>
    </div>
  );
}
