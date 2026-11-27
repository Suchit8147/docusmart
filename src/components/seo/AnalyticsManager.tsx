import { useEffect, useState } from 'react';
import {
  ANALYTICS_CONFIG,
  getStoredConsent,
  setStoredConsent,
  type ConsentChoice,
} from '../../config/analytics';

/**
 * Injects Google Search Console verification tag (if configured) and
 * loads Google Analytics 4 only after explicit user consent.
 */
export function AnalyticsManager() {
  const [consent, setConsent] = useState<ConsentChoice>(() => getStoredConsent());
  const hasGa = Boolean(ANALYTICS_CONFIG.gaMeasurementId);

  // Inject Google Search Console verification meta tag when configured
  useEffect(() => {
    if (!ANALYTICS_CONFIG.gscVerification) return;
    let meta = document.head.querySelector<HTMLMetaElement>(
      'meta[name="google-site-verification"]'
    );
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'google-site-verification';
      document.head.appendChild(meta);
    }
    meta.content = ANALYTICS_CONFIG.gscVerification;
  }, []);

  // Load GA4 script only when configured AND user explicitly accepted
  useEffect(() => {
    if (!hasGa || consent !== 'accepted') return;
    const id = ANALYTICS_CONFIG.gaMeasurementId;
    if (document.getElementById('docusmart-ga4')) return;

    const script = document.createElement('script');
    script.id = 'docusmart-ga4';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);

    const inline = document.createElement('script');
    inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}',{anonymize_ip:true});`;
    document.head.appendChild(inline);
  }, [hasGa, consent]);

  if (!hasGa || consent !== null) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Analytics consent"
      className="fixed bottom-4 right-4 z-50 max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-lg"
    >
      <p className="text-xs leading-relaxed text-slate-600">
        DocuSmart uses optional analytics to understand tool usage. Your PDF files are never
        tracked or uploaded.
      </p>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setStoredConsent('declined');
            setConsent('declined');
          }}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => {
            setStoredConsent('accepted');
            setConsent('accepted');
          }}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          Accept Analytics
        </button>
      </div>
    </div>
  );
}
