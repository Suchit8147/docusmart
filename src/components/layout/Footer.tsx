import { Link } from 'react-router-dom';
import { FileStack } from 'lucide-react';
import { POPULAR_TOOLS } from '../../config/tools';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <FileStack className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                DocuSmart
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Every PDF task. One smart workspace. Free, no-registration browser tools for everyday
              document workflows.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              PDF Tools
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/tools" className="text-slate-600 transition hover:text-blue-600">
                  All PDF Tools
                </Link>
              </li>
              {POPULAR_TOOLS.slice(0, 4).map((tool) => (
                <li key={tool.id}>
                  <Link to={tool.route} className="text-slate-600 transition hover:text-blue-600">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Company
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="text-slate-600 transition hover:text-blue-600">
                  About DocuSmart
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-slate-600 transition hover:text-blue-600">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-600 transition hover:text-blue-600">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Legal
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/privacy" className="text-slate-600 transition hover:text-blue-600">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-slate-600 transition hover:text-blue-600">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="text-slate-600 transition hover:text-blue-600">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} DocuSmart. Free online PDF tools — no sign-up required.</p>
          <p>Every PDF task. One smart workspace.</p>
        </div>
      </div>
    </footer>
  );
}
