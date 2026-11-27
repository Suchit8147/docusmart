export const ANALYTICS_CONFIG = {
  gaMeasurementId: import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() ?? '',
  gscVerification: import.meta.env.VITE_GSC_VERIFICATION?.trim() ?? '',
  adsenseClientId: import.meta.env.VITE_ADSENSE_CLIENT_ID?.trim() ?? '',
};

export const CONSENT_STORAGE_KEY = 'docusmart_analytics_consent';

export type ConsentChoice = 'accepted' | 'declined' | null;

export function getStoredConsent(): ConsentChoice {
  if (typeof window === 'undefined') return null;
  const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  return val === 'accepted' || val === 'declined' ? val : null;
}

export function setStoredConsent(choice: Exclude<ConsentChoice, null>): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
}
