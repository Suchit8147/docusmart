import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TOOLS } from '../../config/tools';
import { TOOL_SEO } from '../../config/toolSeo';

interface ToolSeoSectionProps {
  toolId: string;
}

export function ToolSeoSection({ toolId }: ToolSeoSectionProps) {
  const seo = TOOL_SEO[toolId];
  if (!seo) return null;

  const relatedTools = seo.relatedToolIds
    .map((id) => TOOLS.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <section
      aria-label="Tool guide and frequently asked questions"
      className="mt-10 space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10"
    >
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          How {seo.title.split('—')[0].trim()} works
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{seo.howItWorks}</p>
        <p className="mt-2 text-xs font-medium text-slate-500">
          Supported formats: {seo.supportedFormats}
        </p>
        {seo.limitations && (
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            <strong className="text-slate-700">Limitations:</strong> {seo.limitations}
          </p>
        )}
      </div>

      <div>
        <h2 className="font-display text-lg font-bold text-slate-900">Step-by-step guide</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          {seo.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      {seo.faqs.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Frequently asked questions
          </h2>
          <dl className="mt-3 space-y-4">
            {seo.faqs.map((faq) => (
              <div key={faq.question} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <dt className="text-sm font-semibold text-slate-900">{faq.question}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-600">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {relatedTools.length > 0 && (
        <div className="border-t border-slate-100 pt-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500">
            Related PDF tools
          </h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {relatedTools.map((rel) => (
              <Link
                key={rel.id}
                to={rel.route}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <span>{rel.name}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
