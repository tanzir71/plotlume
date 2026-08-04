import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RuntimeConfig } from '../config/runtime';
import { ThemeProvider } from '../theme/ThemeProvider';
import { EmbedPage } from './EmbedPage';

const config: RuntimeConfig = {
  previewMode: 'live',
  apiBaseUrl: 'https://api.example',
  billingEnabled: false,
  clerkPublishableKey: null,
  checkoutUrls: { starter: null, growth: null, scale: null },
};
const payload = {
  chart: {
    version: '1',
    type: 'line',
    title: 'Spec title',
    description: 'Description',
    data: [{ x: 'A', y: 1 }],
    xKey: 'x',
    series: [{ key: 'y', label: 'Y' }],
  },
  card: {
    title: 'Public card title',
    summary: 'Public summary.',
    findings: ['Public finding one.', 'Public finding two.'],
  },
  theme: {
    mode: 'dark',
    accent: '#19b8c2',
    background: '#1a1d1f',
    foreground: '#f4f4f5',
    grid: '#333333',
    palette: ['#19b8c2'],
    font: 'geist',
    radius: 6,
  },
};

function renderEmbed(path = '/e/opaque') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <EmbedPage config={config} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('live public embed', () => {
  it('shows loading, validates chart/card/theme, and honors returned mode without query override', async () => {
    let resolveResponse!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveResponse = resolve;
          }),
      ),
    );
    renderEmbed();
    expect(screen.getByRole('status').textContent).toContain('Loading chart');
    resolveResponse(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Public card title' })).toBeTruthy();
    expect(screen.getByText('Public summary.')).toBeTruthy();
    expect(screen.getByText('Public finding one.')).toBeTruthy();
    expect(screen.getByTestId('embed-root').getAttribute('data-theme')).toBe('dark');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex,nofollow',
    );
  });

  it('preserves a system query override over returned theme', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 })),
    );
    renderEmbed('/e/opaque?theme=system');
    expect(await screen.findByRole('heading', { name: 'Public card title' })).toBeTruthy();
    expect(screen.getByTestId('embed-root').getAttribute('data-theme')).toBe('system');
  });

  it.each([
    [404, 'Chart not found'],
    [500, 'Chart unavailable'],
  ] as const)('handles %s safely', async (status, heading) => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status })));
    renderEmbed();
    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy();
  });
});
