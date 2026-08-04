import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { createFixtureBuildEnvironment } from './build-fixture-preview';

describe('Vercel fixture-only boundary', () => {
  it('uses only the guarded fixture build and static output directory', () => {
    const configuration = JSON.parse(
      readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'),
    ) as Record<string, unknown>;
    expect(configuration).toMatchObject({
      buildCommand: 'pnpm build:fixture-preview',
      outputDirectory: 'apps/web/dist',
      framework: 'vite',
    });
  });

  it('removes every ambient public value that could enable live services', () => {
    const environment = createFixtureBuildEnvironment({
      VITE_PREVIEW_MODE: 'live',
      VITE_API_BASE_URL: 'https://api.secret-canary.test',
      VITE_BILLING_ENABLED: 'true',
      VITE_CLERK_PUBLISHABLE_KEY: 'pk_live_secret_canary',
      VITE_CHECKOUT_STARTER_URL: 'https://checkout.secret-canary.test/starter',
      VITE_CHECKOUT_GROWTH_URL: 'https://checkout.secret-canary.test/growth',
      VITE_CHECKOUT_SCALE_URL: 'https://checkout.secret-canary.test/scale',
    });

    expect(environment).toMatchObject({
      VITE_PREVIEW_MODE: 'fixture',
      VITE_API_BASE_URL: '',
      VITE_BILLING_ENABLED: 'false',
    });
    expect(environment).not.toHaveProperty('VITE_CLERK_PUBLISHABLE_KEY');
    expect(environment).not.toHaveProperty('VITE_CHECKOUT_STARTER_URL');
    expect(environment).not.toHaveProperty('VITE_CHECKOUT_GROWTH_URL');
    expect(environment).not.toHaveProperty('VITE_CHECKOUT_SCALE_URL');
  });
});
