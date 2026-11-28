import { fireEvent, render, screen } from '@testing-library/react';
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
    palette: ['#19b8c2', '#ff7a59'],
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
    const card = screen.getByRole('heading', { name: 'Public card title' }).closest('article');
    expect(card?.style.getPropertyValue('--primary')).toBe('#19b8c2');
    expect(card?.style.getPropertyValue('--background')).toBe('#1a1d1f');
    expect(card?.style.getPropertyValue('--foreground')).toBe('#f4f4f5');
    expect(card?.style.getPropertyValue('--chart-grid')).toBe('#333333');
    expect(card?.style.getPropertyValue('--chart-1')).toBe('#19b8c2');
    expect(card?.style.getPropertyValue('--chart-2')).toBe('#ff7a59');
    expect(card?.style.getPropertyValue('--font-family')).toContain('Geist');
    expect(card?.style.getPropertyValue('--radius')).toBe('6px');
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
    const card = screen.getByRole('heading', { name: 'Public card title' }).closest('article');
    expect(card?.style.getPropertyValue('--background')).toBe('#1a1d1f');
    expect(card?.style.getPropertyValue('--chart-2')).toBe('#ff7a59');
  });

  it.each([
    [404, 'Chart not found'],
    [500, 'Chart unavailable'],
  ] as const)('handles %s safely', async (status, heading) => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status })));
    renderEmbed();
    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy();
  });

  it('folds findings into the footer and shows the data table on demand', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 })),
    );
    const { container } = renderEmbed();
    await screen.findByRole('heading', { name: 'Public card title' });
    expect(screen.getByText('2 verified findings')).toBeTruthy();
    expect(container.querySelector('.em-card svg')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Data' }));
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy();
  });
});
