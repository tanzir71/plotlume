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
      clerkPublishableKey: null,
      checkoutUrls: { starter: null, growth: null, scale: null },
    });
  });

  it('accepts only public live runtime integrations', () => {
    expect(
      resolveRuntimeConfig({
        VITE_PREVIEW_MODE: 'live',
        VITE_API_BASE_URL: ' https://api.plotlume.com ',
        VITE_BILLING_ENABLED: 'true',
        VITE_CLERK_PUBLISHABLE_KEY: 'pk_test_public',
        VITE_CHECKOUT_STARTER_URL: 'https://checkout.example/starter',
        VITE_CHECKOUT_GROWTH_URL: undefined,
        VITE_CHECKOUT_SCALE_URL: undefined,
      }),
    ).toEqual({
      previewMode: 'live',
      apiBaseUrl: 'https://api.plotlume.com',
      billingEnabled: true,
      clerkPublishableKey: 'pk_test_public',
      checkoutUrls: {
        starter: 'https://checkout.example/starter',
        growth: null,
        scale: null,
      },
    });
  });
});
