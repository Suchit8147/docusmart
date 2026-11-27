import { FaqSection } from '../components/landing/FaqSection';
import { SeoHead } from '../components/seo/SeoHead';

export function FaqPage() {
  return (
    <>
      <SeoHead
        title="Frequently Asked Questions — DocuSmart"
        description="Answers to common questions about DocuSmart browser PDF processing, privacy, supported file formats, and plans."
        canonicalPath="/faq"
      />
      <div className="bg-slate-50/60 py-8">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            DocuSmart Help & FAQ
          </h1>
        </div>
      </div>
      <FaqSection />
    </>
  );
}
