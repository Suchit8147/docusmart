import {
  ArrowRight,
  Download,
  Laptop,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FaqSection } from '../components/landing/FaqSection';
import { HeroWorkspacePreview } from '../components/landing/HeroWorkspacePreview';
import { AdSlot } from '../components/monetization/AdSlot';
import { SeoHead } from '../components/seo/SeoHead';
import { ToolCard } from '../components/ui/ToolCard';
import { POPULAR_TOOLS } from '../config/tools';

const WHY_ITEMS = [
  {
    icon: Layers,
    title: 'Simple workflow',
    description:
      'Clean, distraction-free screens designed so you can complete any PDF task in a few clicks.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy-focused processing',
    description:
      'Built to process files directly in your browser wherever practical, keeping your documents on your device.',
  },
  {
    icon: Zap,
    title: 'Free & no sign-up',
    description:
      'Use every available PDF tool immediately without creating an account, logging in, or entering personal details.',
  },
  {
    icon: Laptop,
    title: 'Works across devices',
    description:
      'Responsive layouts crafted for desktop, tablet, and mobile browsers with consistent controls.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: UploadCloud,
    title: 'Upload your PDF.',
    description: 'Select or drag and drop the PDF or image files you want to work with.',
  },
  {
    step: '02',
    icon: SlidersHorizontal,
    title: 'Choose your operation.',
    description: 'Pick the tool you need and adjust simple options like page order or layout.',
  },
  {
    step: '03',
    icon: Download,
    title: 'Download your result.',
    description: 'Export your updated PDF right away with a clean, ready-to-share file.',
  },
];

export function HomePage() {
  return (
    <>
      <SeoHead
        title="DocuSmart — Every PDF task. One smart workspace."
        description="Free, no-registration online PDF tools. Compress, merge, split, rotate, watermark, OCR, and convert PDFs privately in your browser."
        canonicalPath="/"
      />
      {/* Hero Section */}
      <section className="border-b border-slate-100 bg-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-1 text-xs font-medium text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              100% Free · No sign-up required
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.12]">
              Every PDF task. One smart workspace.
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Compress, convert, merge, edit and manage your PDFs with one simple, secure workspace —
              completely free and without registration.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/tools"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Explore PDF Tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/merge-pdf"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Start Merging PDFs
              </Link>
            </div>

            <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              Client-side processing keeps your files on your device for supported browser tools.
            </p>
          </div>

          <div className="lg:col-span-6">
            <HeroWorkspacePreview />
          </div>
        </div>
      </section>

      {/* Popular PDF Tools */}
      <section className="bg-slate-50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Popular PDF Tools
              </h2>
              <p className="mt-3 max-w-2xl text-base text-slate-600">
                Everything you need to organize, convert, and enhance your documents in one place.
              </p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
            >
              View all tools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {POPULAR_TOOLS.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>

      {/* Why DocuSmart */}
      <section id="features" className="border-t border-slate-100 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Why DocuSmart
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Thoughtful design and reliable document tools without unnecessary complexity.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-100 bg-slate-50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              How it works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              A straightforward three-step flow from start to finish — no account needed.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200 bg-white p-7 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-display text-sm font-bold text-slate-300">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mx-auto mt-12 max-w-4xl">
            <AdSlot placement="homepage-mid" />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <FaqSection />
    </>
  );
}
