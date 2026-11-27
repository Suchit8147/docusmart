import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { AnalyticsManager } from './components/seo/AnalyticsManager';
import { TOOLS } from './config/tools';
import { HomePage } from './pages/HomePage';

const ToolsPage = lazy(() =>
  import('./pages/ToolsPage').then((m) => ({ default: m.ToolsPage }))
);
const ToolWorkspacePage = lazy(() =>
  import('./pages/ToolWorkspacePage').then((m) => ({ default: m.ToolWorkspacePage }))
);
const PdfEditorPage = lazy(() =>
  import('./features/pdf-editor/PdfEditorPage').then((m) => ({
    default: m.PdfEditorPage,
  }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const DisclaimerPage = lazy(() =>
  import('./pages/DisclaimerPage').then((m) => ({ default: m.DisclaimerPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const InfoPage = lazy(() =>
  import('./pages/InfoPage').then((m) => ({ default: m.InfoPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <span
          className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
          aria-hidden="true"
        />
        <span>Loading workspace...</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <AnalyticsManager />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/pdf-editor" element={<PdfEditorPage />} />
          {TOOLS.filter((tool) => tool.route !== '/pdf-editor').map((tool) => (
            <Route
              key={tool.id}
              path={tool.route}
              element={<ToolWorkspacePage tool={tool} />}
            />
          ))}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route
            path="*"
            element={
              <InfoPage
                title="Page not found"
                description="The page you requested could not be found. Use the navigation above to return to DocuSmart."
              />
            }
          />
        </Routes>
      </Suspense>
    </Layout>
  );
}
