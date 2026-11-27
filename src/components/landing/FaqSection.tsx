import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does DocuSmart process my PDF files?',
    answer:
      'DocuSmart is designed around browser-first PDF processing wherever practical, meaning supported operations run directly on your device without uploading your documents to an external server.',
  },
  {
    question: 'Are my documents private when using DocuSmart?',
    answer:
      'Yes. Client-side tools process files locally in your browser memory. When future server-assisted tools are introduced, we will clearly label them and explain how files are handled before you upload.',
  },
  {
    question: 'Which file formats are supported?',
    answer:
      'DocuSmart focuses on standard PDF documents (.pdf) across all core tools, alongside common image formats like JPG and PNG for Image to PDF, with Word (.docx) conversions on our roadmap.',
  },
  {
    question: 'Is DocuSmart completely free to use?',
    answer:
      'Yes. DocuSmart is 100% free with no registration, no account required, and no paid subscriptions.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="border-t border-slate-100 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Clear answers on how DocuSmart handles your files, privacy, and plans.
          </p>
        </div>

        <div className="mt-12 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="px-6 py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg"
                >
                  <span className="font-display text-base font-semibold text-slate-900">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
