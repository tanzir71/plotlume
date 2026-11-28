import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App';
import type { RuntimeConfig } from './config/runtime';

const fixtureConfig: RuntimeConfig = {
  previewMode: 'fixture',
  apiBaseUrl: null,
  billingEnabled: false,
  clerkPublishableKey: null,
  checkoutUrls: { starter: null, growth: null, scale: null },
};

describe('/gallery route', () => {
  it('serves the chart gallery with noindex metadata', async () => {
    window.history.pushState({}, '', '/gallery');
    render(<App config={fixtureConfig} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '46 chart types. One portable spec.',
    );
    expect(document.querySelectorAll('[data-pl-mark]').length).toBeGreaterThan(500);
    await waitFor(() => expect(document.title).toBe('Chart gallery — Plotlume'));
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex,nofollow',
    );
  });
});
