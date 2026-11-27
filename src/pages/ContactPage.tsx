import { useState, type FormEvent } from 'react';
import { Check, Copy, Mail, Send } from 'lucide-react';
import { SeoHead } from '../components/seo/SeoHead';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';

const SUPPORT_EMAIL = 'businesswithsuchit@gmail.com';

export function ContactPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [mailtoOpened, setMailtoOpened] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const buildMailtoUrl = () => {
    const cleanSubject = subject.trim() || 'DocuSmart Inquiry';
    const body = [
      `Name: ${fullName.trim()}`,
      `Reply-To: ${email.trim()}`,
      '',
      message.trim(),
    ].join('\n');

    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      cleanSubject
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMailtoOpened(false);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!subject.trim()) {
      setError('Please enter a subject for your message.');
      return;
    }

    if (!message.trim() || message.trim().length < 10) {
      setError('Please enter a message (at least 10 characters).');
      return;
    }

    const mailtoUrl = buildMailtoUrl();
    window.location.href = mailtoUrl;
    setMailtoOpened(true);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <>
      <SeoHead
        title="Contact DocuSmart — Support & Feedback"
        description="We'd love to hear from you. Contact the DocuSmart team with questions, bug reports, or suggestions."
        canonicalPath="/contact"
      />
      <section className="bg-slate-50/60 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Contact DocuSmart
            </h1>
            <p className="mt-1 text-xs text-slate-500">Last updated: November 27, 2026</p>

            <div className="mt-6">
              <h2 className="font-display text-xl font-bold text-slate-900">
                We&apos;d Love to Hear From You
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Have a question, found a problem, or want to share a suggestion? Contact the
                DocuSmart team.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                <Mail className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                <span className="font-medium text-slate-700">Email:</span>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-semibold text-blue-600 underline hover:text-blue-700"
                >
                  {SUPPORT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy email
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Contact Form */}
            <div className="mt-8 border-t border-slate-100 pt-8">
              <h2 className="font-display text-lg font-bold text-slate-900">Send a Message</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Submitting this form opens your default email application with your message
                pre-addressed to {SUPPORT_EMAIL}.
              </p>

              {error && (
                <Alert variant="error" onDismiss={() => setError(null)} className="mt-4">
                  {error}
                </Alert>
              )}

              {mailtoOpened && (
                <Alert variant="info" title="Email application opened" className="mt-4">
                  <p>
                    Your email client should open with a draft addressed to{' '}
                    <strong>{SUPPORT_EMAIL}</strong>. If your browser did not open an email app,
                    you can email us directly at{' '}
                    <a href={buildMailtoUrl()} className="font-semibold underline">
                      {SUPPORT_EMAIL}
                    </a>
                    .
                  </p>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Full name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Email address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Question, bug report, or suggestion"
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your question or issue..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <Button type="submit" size="lg">
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send Message
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
