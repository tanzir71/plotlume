import { describe, expect, it } from 'vitest';

import { resolveRuntimeConfig } from './runtime';

describe('resolveRuntimeConfig', () => {
  it('blocks live API and billing access in fixture preview mode', () => {
    const config = resolveRuntimeConfig({
      VITE_PREVIEW_MODE: 'fixture',
      VITE_API_BASE_URL: 'https://live-api.example.com',
      VITE_BILLING_ENABLED: 'true',
    });

    expect(config).toEqual({
      previewMode: 'fixture',
      apiBaseUrl: null,
      billingEnabled: false,
    });
  });
});
