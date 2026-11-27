import { SeoHead } from '../components/seo/SeoHead';

export function PrivacyPage() {
  return (
    <>
      <SeoHead
        title="Privacy Policy — DocuSmart"
        description="Read how DocuSmart handles local browser PDF processing, external model downloads, analytics consent, and Google AdSense cookies."
        canonicalPath="/privacy"
      />
      <section className="bg-slate-50/60 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Applies to the DocuSmart free online PDF workspace
            </p>

            <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Local Browser File Processing
                </h2>
                <p className="mt-2">
                  DocuSmart requires no account, sign-up, or login. All implemented PDF tools (Merge,
                  Split, Rotate, Extract, Remove, Image to PDF, Compress, Word to PDF, PDF to Word,
                  PDF OCR, Watermark, Page Numbers, and Basic PDF Editor) execute locally inside your
                  browser using client-side libraries. Your documents remain on your device and are
                  not uploaded to a DocuSmart server.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. External Resources &amp; Model Downloads
                </h2>
                <p className="mt-2">
                  No third-party service receives your PDF files. When you run PDF OCR for the first
                  time, your browser downloads the English Tesseract language model from a public
                  CDN so text recognition can run locally on your device.
                </p>
              </section>

              <section>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. Analytics &amp; Google AdSense Cookies
                </h2>
                <p className="mt-2">
                  Optional analytics (such as Google Analytics 4) only load when configured by the
                  site operator and explicitly accepted by you via the consent prompt. When Google
                  AdSense is enabled after approval, third-party vendors, including Google, use
                  cookies to serve ads based on your prior visits to this or other websites. You
                  may opt out of personalized advertising by visiting{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-600 underline"
                  >
                    Google Ads Settings
                  </a>
                  .
                </p>
              </section>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
