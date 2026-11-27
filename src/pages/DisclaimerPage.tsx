import { SeoHead } from '../components/seo/SeoHead';

export function DisclaimerPage() {
  return (
    <>
      <SeoHead
        title="Disclaimer — DocuSmart"
        description="Read the DocuSmart disclaimer regarding general information, tool accuracy, document responsibility, third-party services, and advertising."
        canonicalPath="/disclaimer"
      />
      <section className="bg-slate-50/60 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Disclaimer
            </h1>
            <p className="mt-2 text-xs text-slate-500">Last updated: November 27, 2026</p>

            <div className="mt-8 space-y-7 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  General Information
                </h2>
                <p className="mt-2">
                  DocuSmart provides online PDF tools intended to help users perform common
                  document operations. The information and tools on this website are provided for
                  general informational and practical purposes.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Accuracy and Reliability
                </h2>
                <p className="mt-2">
                  We make reasonable efforts to maintain our tools, but we do not guarantee that
                  every operation will work perfectly with every PDF document. Results may vary
                  depending on document structure, fonts, encryption, file size and compatibility.
                  Users should review processed documents before relying on them.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Document Responsibility
                </h2>
                <p className="mt-2">
                  Users are responsible for ensuring that they have the necessary rights and
                  permissions to process the documents they upload or open in the workspace. Users
                  should maintain their own backups of important original documents.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  No Professional Advice
                </h2>
                <p className="mt-2">
                  DocuSmart does not provide legal, financial or professional document advice.
                  Users should seek qualified advice where appropriate.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Third-Party Services
                </h2>
                <p className="mt-2">
                  The website may use third-party services for hosting, analytics, advertising or
                  other functionality (such as Google Analytics when configured and consented to, or
                  public CDN delivery for the English OCR language model). Please review{' '}
                  <a
                    href="https://policies.google.com/privacy"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-600 underline"
                  >
                    Google&apos;s Privacy Policy
                  </a>{' '}
                  for details on how Google handles analytics and advertising data.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Advertising Disclaimer
                </h2>
                <p className="mt-2">
                  DocuSmart may display advertisements through third-party advertising providers,
                  including Google AdSense if approved. Advertisements may be selected using cookies
                  or similar technologies, subject to applicable privacy settings and policies (see{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-600 underline"
                  >
                    Google Ads Settings
                  </a>
                  ). DocuSmart does not necessarily endorse products or services shown in
                  advertisements.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Limitation of Liability
                </h2>
                <p className="mt-2">
                  To the extent permitted by applicable law, DocuSmart is not responsible for losses
                  arising from reliance on processed documents, service interruptions, file
                  corruption or incompatibility. Nothing in this disclaimer excludes liability where
                  exclusion is prohibited by law.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Changes to This Disclaimer
                </h2>
                <p className="mt-2">
                  We may update this disclaimer when our services or policies change. Updated
                  information will be published on this page.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">Contact</h2>
                <p className="mt-2">
                  For questions about this disclaimer, contact:{' '}
                  <a
                    href="mailto:businesswithsuchit@gmail.com"
                    className="font-medium text-blue-600 underline"
                  >
                    businesswithsuchit@gmail.com
                  </a>
                </p>
              </section>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
