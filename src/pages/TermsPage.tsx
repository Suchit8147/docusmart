import { SeoHead } from '../components/seo/SeoHead';

export function TermsPage() {
  return (
    <>
      <SeoHead
        title="Terms and Conditions — DocuSmart"
        description="Review the Terms and Conditions for using the free DocuSmart online PDF tools workspace."
        canonicalPath="/terms"
      />
      <section className="bg-slate-50/60 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
              Terms and Conditions
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Standard service terms for DocuSmart
            </p>

            <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Free Access &amp; Use of Service
                </h2>
                <p className="mt-2">
                  DocuSmart provides free, browser-based PDF utilities on an &ldquo;as-is&rdquo;
                  basis with no registration required. You are responsible for ensuring you have the
                  legal right to process, modify, or convert any documents you open in the
                  workspace.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Output Verification
                </h2>
                <p className="mt-2">
                  Always review converted, compressed, OCR-extracted, or edited documents before
                  submitting them for official, legal, or archival use. Keep backups of original
                  files.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. Advertising &amp; Availability
                </h2>
                <p className="mt-2">
                  DocuSmart is supported by non-intrusive advertising (once approved and enabled).
                  Tool availability and browser file-size limits may be adjusted to maintain
                  performance and stability.
                </p>
              </section>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
