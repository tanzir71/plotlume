import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { App } from './App';

describe('App', () => {
  it('identifies the bootstrapped Plotlume client', () => {
    expect(renderToStaticMarkup(<App />)).toContain('Plotlume');
  });

  it('marks live API and billing access as disabled in fixture mode', () => {
    const markup = renderToStaticMarkup(
      <App
        config={{
          previewMode: 'fixture',
          apiBaseUrl: null,
          billingEnabled: false,
        }}
      />,
    );

    expect(markup).toContain('data-preview-mode="fixture"');
    expect(markup).toContain('data-api-access="disabled"');
    expect(markup).toContain('data-billing-access="disabled"');
  });
});
