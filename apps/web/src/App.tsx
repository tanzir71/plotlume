import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { ApiKeysPage, BillingPage, UsagePage } from './app/AccountPages';
import { DashboardShell } from './app/DashboardShell';
import { PlaygroundPage } from './app/PlaygroundPage';
import { AuthRuntimeProvider, ProtectedApp } from './auth/AuthRuntime';
import { runtimeConfig, type RuntimeConfig } from './config/runtime';
import { EmbedPage } from './embed/EmbedPage';
import { Seo } from './components/Seo';
import { DocsPage } from './pages/DocsPage';
import { InformationPage } from './pages/InformationPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PricingPage } from './pages/PricingPage';
import { SeoLandingPage } from './pages/SeoLandingPage';
import { GalleryPage } from './pages/GalleryPage';
import { LandingPage } from './landing/LandingPage';
import { ChartTypePage } from './charts/ChartTypePage';
import { StudioPage } from './studio/StudioPage';
import { LibraryPage } from './library/LibraryPage';
import { ActionRunsPage } from './distribution/ActionRunsPage';
import { AgentsPage } from './distribution/AgentsPage';
import { DataSourcesPage } from './distribution/DataSourcesPage';
// @seam:web-imports
import { ThemeProvider } from './theme/ThemeProvider';

const ClerkRuntime = lazy(() => import('./auth/ClerkRuntime'));

export interface AppProps {
  config?: RuntimeConfig;
}

function RuntimeAuthBoundary({ config, children }: { config: RuntimeConfig; children: ReactNode }) {
  const [clientReady, setClientReady] = useState(false);

  useEffect(() => setClientReady(true), []);

  if (config.previewMode === 'fixture') {
    return (
      <AuthRuntimeProvider
        value={{
          status: 'fixture',
          user: { displayName: 'Amina Rahman', initials: 'AR' },
        }}
      >
        {children}
      </AuthRuntimeProvider>
    );
  }

  // Keep the server and the browser's first provider tree identical. Clerk mounts only
  // after hydration, so a live publishable key cannot invalidate the prerendered DOM.
  if (!clientReady) {
    return <AuthRuntimeProvider value={{ status: 'loading' }}>{children}</AuthRuntimeProvider>;
  }

  if (!config.clerkPublishableKey) {
    return <AuthRuntimeProvider value={{ status: 'unconfigured' }}>{children}</AuthRuntimeProvider>;
  }

  return (
    <Suspense
      fallback={<AuthRuntimeProvider value={{ status: 'loading' }}>{children}</AuthRuntimeProvider>}
    >
      <ClerkRuntime publishableKey={config.clerkPublishableKey}>{children}</ClerkRuntime>
    </Suspense>
  );
}

export function AppRoutes({ config }: { config: RuntimeConfig }) {
  const dashboard = (path: string, title: string, content: ReactNode) => (
    <>
      <Seo
        title={`${title} — Plotlume`}
        description={`${title} in the protected Plotlume dashboard.`}
        path={path}
        noindex
        structuredData={[]}
      />
      <ProtectedApp>
        <DashboardShell config={config}>{content}</DashboardShell>
      </ProtectedApp>
    </>
  );
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/ai-chart-api" element={<SeoLandingPage path="/ai-chart-api" />} />
      <Route path="/json-to-chart" element={<SeoLandingPage path="/json-to-chart" />} />
      <Route path="/csv-to-chart" element={<SeoLandingPage path="/csv-to-chart" />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/docs" element={<DocsPage />} />
      <Route path="/privacy" element={<InformationPage path="/privacy" />} />
      <Route path="/terms" element={<InformationPage path="/terms" />} />
      <Route path="/status" element={<InformationPage path="/status" />} />
      <Route path="/e/:opaqueId" element={<EmbedPage config={config} />} />
      <Route path="/app" element={<Navigate to="/app/charts" replace />} />
      <Route
        path="/app/playground"
        element={dashboard('/app/playground', 'Playground', <PlaygroundPage config={config} />)}
      />
      <Route
        path="/app/charts"
        element={dashboard('/app/charts', 'Charts', <LibraryPage config={config} />)}
      />
      <Route
        path="/app/api-keys"
        element={dashboard('/app/api-keys', 'API keys', <ApiKeysPage config={config} />)}
      />
      <Route
        path="/app/usage"
        element={dashboard('/app/usage', 'Usage', <UsagePage config={config} />)}
      />
      <Route
        path="/app/billing"
        element={dashboard('/app/billing', 'Billing', <BillingPage config={config} />)}
      />
      <Route
        path="/gallery"
        element={
          <>
            <Seo
              title="Chart gallery — Plotlume"
              description="46 portable chart types rendered from one JSON spec."
              path="/gallery"
              noindex
              structuredData={[]}
            />
            <GalleryPage />
          </>
        }
      />
      <Route path="/charts/:type" element={<ChartTypePage />} />
      <Route
        path="/app/studio"
        element={
          <>
            <Seo
              title="Studio — Plotlume"
              description="Make a chart from your data in the Plotlume studio."
              path="/app/studio"
              noindex
              structuredData={[]}
            />
            <ProtectedApp>
              <StudioPage />
            </ProtectedApp>
          </>
        }
      />
      <Route
        path="/app/data"
        element={dashboard('/app/data', 'Data sources', <DataSourcesPage />)}
      />
      <Route
        path="/app/action"
        element={dashboard('/app/action', 'Action runs', <ActionRunsPage />)}
      />
      <Route path="/app/agents" element={dashboard('/app/agents', 'Agents', <AgentsPage />)} />
      {/* @seam:web-routes */}
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export function App({ config = runtimeConfig }: AppProps = {}) {
  return (
    <BrowserRouter basename={routerBasename}>
      <AppContent config={config} />
    </BrowserRouter>
  );
}

export function AppContent({ config = runtimeConfig }: AppProps = {}) {
  const content = <AppRoutes config={config} />;
  return (
    <div
      className="app-root"
      data-preview-mode={config.previewMode}
      data-api-access={config.apiBaseUrl === null ? 'disabled' : 'enabled'}
      data-billing-access={config.billingEnabled ? 'enabled' : 'disabled'}
    >
      {config.previewMode === 'fixture' ? (
        <div className="fixture-preview-banner" role="status">
          Fixture-only preview — live API, authentication, and checkout are disabled.
        </div>
      ) : null}
      <ThemeProvider>
        <RuntimeAuthBoundary config={config}>{content}</RuntimeAuthBoundary>
      </ThemeProvider>
    </div>
  );
}
