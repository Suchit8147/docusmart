import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface InfoPageProps {
  title: string;
  description: string;
}

export function InfoPage({ title, description }: InfoPageProps) {
  return (
    <section className="bg-slate-50/60 py-16 sm:py-24">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">{description}</p>
        </div>
      </div>
    </section>
  );
}
