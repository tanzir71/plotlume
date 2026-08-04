import { runtimeConfig, type RuntimeConfig } from './config/runtime';

export interface AppProps {
  config?: RuntimeConfig;
}

export function App({ config = runtimeConfig }: AppProps = {}) {
  return (
    <main
      data-preview-mode={config.previewMode}
      data-api-access={config.apiBaseUrl === null ? 'disabled' : 'enabled'}
      data-billing-access={config.billingEnabled ? 'enabled' : 'disabled'}
    >
      <h1>Plotlume</h1>
    </main>
  );
}
