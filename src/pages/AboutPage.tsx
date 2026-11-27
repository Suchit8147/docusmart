import { CheckCircle2, FileStack, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/seo/SeoHead';

const OFFERED_TOOLS = [
  'Compressing PDF files (structural optimization and image recompression).',
  'Merging, splitting, extracting, and removing PDF pages.',
  'Converting between PDF and Word (.docx) documents.',
  'Converting JPG and PNG images into PDFs.',
  'Organizing and rotating PDF pages.',
  'Adding custom text watermarks, page numbers, and basic page overlays.',
  'Extracting English text from scanned PDFs using OCR.',
];

const APPROACH_ITEMS = [
  'Free access without mandatory registration.',
  'Simple and user-friendly interface.',
  'Convenient document processing.',
  'Transparency about tool limitations.',
  'Privacy-conscious document handling.',
];

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="About DocuSmart — Every PDF task. One smart workspace."
        description="Welcome to DocuSmart, a free online PDF tools platform built to make essential PDF operations accessible without subscriptions or mandatory registration."
        canonicalPath="/about"
      />
      <section className="bg-slate-50/60 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              <FileStack className="h-3.5 w-3.5" aria-hidden="true" />
              About Us
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              About DocuSmart
            </h1>
            <p className="mt-2 text-base font-semibold text-blue-600">
              Every PDF task. One smart workspace.
            </p>
            <p className="mt-1 text-xs text-slate-500">Last updated: November 27, 2026</p>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              <p>
                Welcome to DocuSmart, a free online PDF tools platform designed to make working with
                documents simpler and more convenient.
              </p>
              <p>
                We created DocuSmart with one goal: to make essential PDF operations accessible to
                everyone without complicated software, expensive subscriptions or mandatory account
                registration.
              </p>
            </div>

            <section className="mt-10 border-t border-slate-100 pt-8">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Why We Built DocuSmart
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Working with PDF documents is part of everyday life for students, professionals,
                businesses and individuals. Simple tasks such as merging files, compressing
                documents, converting formats and organizing pages should not require complicated
                software.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                We built DocuSmart to bring these essential tools together in one easy-to-use
                workspace.
              </p>
            </section>

            <section className="mt-10 border-t border-slate-100 pt-8">
              <h2 className="font-display text-xl font-bold text-slate-900">What We Offer</h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                DocuSmart currently provides working browser-based tools for:
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 sm:text-base">
                {OFFERED_TOOLS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-10 border-t border-slate-100 pt-8">
              <h2 className="font-display text-xl font-bold text-slate-900">Our Approach</h2>
              <ul className="mt-4 space-y-2 text-sm text-slate-600 sm:text-base">
                {APPROACH_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
                <strong className="text-slate-900">How processing works:</strong> All currently
                implemented DocuSmart tools run locally inside your web browser using client-side
                libraries (such as pdf-lib, PDF.js, Mammoth, and docx). Your documents are not
                uploaded to a DocuSmart server. When you run PDF OCR for the first time, your
                browser fetches the English Tesseract.js language model from a public CDN so text
                recognition can execute locally on your device.
              </div>
            </section>

            <section className="mt-10 border-t border-slate-100 pt-8">
              <h2 className="font-display text-xl font-bold text-slate-900">Our Mission</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Our mission is to make everyday document management easier, faster and more
                accessible.
              </p>
              <p className="mt-2 text-sm font-medium text-slate-800 sm:text-base">
                Thank you for using DocuSmart.
              </p>
            </section>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-100 pt-8">
              <Link
                to="/tools"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Explore All PDF Tools
              </Link>
              <Link
                to="/contact"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Contact Us
              </Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
