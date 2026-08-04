import { describe, expect, it } from 'vitest';

import { createFixtureBuildEnvironment } from './build-fixture-preview';

describe('createFixtureBuildEnvironment', () => {
  it('replaces hostile public build variables with fixture-safe values', () => {
    const environment = createFixtureBuildEnvironment({
      PATH: 'preserved-path',
      VITE_PREVIEW_MODE: 'live',
      VITE_API_BASE_URL: 'https://live-api.example.com',
      VITE_BILLING_ENABLED: 'true',
      VITE_UNRELATED_LIVE_VALUE: 'must-not-leak',
    });

    expect(environment).toMatchObject({
      PATH: 'preserved-path',
      VITE_PREVIEW_MODE: 'fixture',
      VITE_API_BASE_URL: '',
      VITE_BILLING_ENABLED: 'false',
    });
    expect(environment).not.toHaveProperty('VITE_UNRELATED_LIVE_VALUE');
  });
});
