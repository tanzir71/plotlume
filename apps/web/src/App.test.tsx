import { createChartResponseSchema } from '@plotlume/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { App } from './App';
import type { RuntimeConfig } from './config/runtime';

const fixtureConfig: RuntimeConfig = {
  previewMode: 'fixture',
  apiBaseUrl: null,
  billingEnabled: false,
  clerkPublishableKey: null,
  checkoutUrls: { starter: null, growth: null, scale: null },
};

function renderRoute(path: string) {
  window.history.pushState({}, '', path);
  return render(<App config={fixtureConfig} />);
}

describe('public routes', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.head.querySelectorAll('[data-plotlume-meta]').forEach((node) => node.remove());
    sessionStorage.clear();
    localStorage.clear();
  });

  it('renders the exact homepage promise and deterministic metadata', async () => {
    renderRoute('/');

    expect(
      screen.getByRole('heading', { name: 'Make your data impossible to miss.' }),
    ).toBeTruthy();
    expect(screen.getByText('The AI chart API for JSON and CSV.', { exact: false })).toBeTruthy();
    expect(
      screen.getByText(
        'Revenue increased from 50 in 2022 to 93 in 2026, a 38% total growth. Growth accelerated after 2024, with the largest gain in the final year.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText('Revenue reached a new high in 2026 at 93, up 20% year over year.'),
    ).toBeTruthy();
    expect(
      screen.getByText('Growth accelerated after 2024, adding 29 units across the last two years.'),
    ).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Get API key' })[0]?.getAttribute('href')).toBe(
      '/app/api-keys',
    );
    await waitFor(() => expect(document.title).toBe('Plotlume — AI Chart API for JSON & CSV'));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain('/');
    const examples = screen.getByTestId('home-api-examples').textContent ?? '';
    expect(examples).toContain('"mode": "flash"');
    expect(examples).toContain('"format": "json"');
    expect(examples).toContain('"rows": [{');
    expect(examples).toContain('"card": {');
    expect(examples).toContain('Status  201');
    expect(examples).not.toContain('"type": "json"');
    const response = JSON.parse(
      screen.getByTestId('home-response-example').textContent ?? '{}',
    ) as {
      card?: { findings?: string[] };
      findings?: string[];
    };
    expect(response.findings).toBeUndefined();
    expect(response.card?.findings).toEqual(['Revenue reached a new high in 2026.']);
    expect(createChartResponseSchema.safeParse(response).success).toBe(true);
  });

  it.each([
    ['/ai-chart-api', 'AI Chart API'],
    ['/json-to-chart', 'JSON to chart'],
    ['/csv-to-chart', 'CSV to chart'],
  ])('renders focused SEO route %s', (path, heading) => {
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Read the docs' }).getAttribute('href')).toBe('/docs');
  });

  it('shows only the approved prepaid pricing', () => {
    renderRoute('/pricing');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['1,000 credits', '$29', '4,000 credits', '$79', '12,000 credits']) {
      expect(screen.getByText(copy)).toBeTruthy();
    }
    expect(screen.queryByText(/month/i)).toBeNull();
  });

  it('documents API endpoints and embed themes with real shipped examples', async () => {
    const user = userEvent.setup();
    renderRoute('/docs');
    expect(
      screen.getByRole('heading', { name: 'Create clear charts from one API call' }),
    ).toBeTruthy();
    expect(screen.getByText('POST /v1/charts')).toBeTruthy();
    expect(screen.getByText('GET /v1/charts/:id')).toBeTruthy();
    expect(screen.getByText('DELETE /v1/charts/:id')).toBeTruthy();
    expect(screen.getByText('GET /v1/usage')).toBeTruthy();
    expect(screen.getByText(/<iframe/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dark preview' })).toBeTruthy();
    expect(
      screen.getByText('Every generated chart includes a responsive, unlisted URL.'),
    ).toBeTruthy();
    expect(screen.getByText(/"format":"json"/)).toBeTruthy();
    expect(screen.queryByText(/"type":"json"/)).toBeNull();
    const example = () => screen.getByTestId('request-example').textContent ?? '';
    expect(example()).toContain('"rows":[{');
    expect(example()).not.toContain('"rows":[]');
    await user.click(screen.getByRole('tab', { name: 'TypeScript' }));
    expect(example()).toContain('fetch(');
    expect(example()).not.toContain('plotlume.charts.create');
    await user.click(screen.getByRole('tab', { name: 'Python' }));
    expect(example()).toContain('requests.post(');
    expect(example()).not.toContain('plotlume.charts.create');
    const docsResponse = JSON.parse(
      screen.getByTestId('docs-response-example').textContent ?? '{}',
    ) as unknown;
    expect(createChartResponseSchema.safeParse(docsResponse).success).toBe(true);
  });

  it('applies the shared system theme preference to the public product', async () => {
    const user = userEvent.setup();
    renderRoute('/');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'system');
    expect(localStorage.getItem('plotlume-theme')).toBe('system');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('renders stable not-found UI for /404 and unknown routes', () => {
    const { unmount } = renderRoute('/404');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
    unmount();
    renderRoute('/definitely-missing');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });
});

describe('dashboard product', () => {
  it('owns canonical noindex metadata for dashboard routes', async () => {
    document.head.querySelectorAll('title, [data-plotlume-meta]').forEach((node) => node.remove());
    renderRoute('/app/playground');

    await waitFor(() => expect(document.title).toBe('Playground — Plotlume'));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://plotlume.com/app/playground',
    );
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex,nofollow',
    );
  });

  it('fails safely when live authentication is not configured', async () => {
    window.history.pushState({}, '', '/app/playground');
    render(
      <App
        config={{
          ...fixtureConfig,
          previewMode: 'live',
          apiBaseUrl: 'https://api.example',
        }}
      />,
    );
    expect(
      await screen.findByRole('heading', { name: 'Authentication is not configured' }),
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Create a chart' })).toBeNull();
  });

  it('redirects /app to the fixture-safe playground', async () => {
    renderRoute('/app');
    expect(await screen.findByRole('heading', { name: 'Create a chart' })).toBeTruthy();
    const root = screen.getByTestId('application-root');
    expect(root.getAttribute('data-preview-mode')).toBe('fixture');
    expect(root.getAttribute('data-api-access')).toBe('disabled');
    expect(root.getAttribute('data-billing-access')).toBe('disabled');
  });

  it('updates model and data tab selection locally', async () => {
    const user = userEvent.setup();
    renderRoute('/app/playground');
    await user.click(screen.getByRole('button', { name: 'Pro' }));
    expect(screen.getByRole('button', { name: 'Pro' }).getAttribute('aria-pressed')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'CSV' }));
    expect(screen.getByRole('button', { name: 'CSV' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByLabelText('Chart data').textContent).toContain('month,revenue');
  });

  it('validates input then generates a deterministic local result', async () => {
    const user = userEvent.setup();
    renderRoute('/app/playground');
    const prompt = screen.getByLabelText('Prompt');
    fireEvent.change(prompt, { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Generate chart' }));
    expect(screen.getByRole('alert').textContent).toContain('prompt');

    await user.type(prompt, 'Show revenue growth');
    await user.click(screen.getByRole('button', { name: 'Generate chart' }));
    expect(
      await screen.findByRole('heading', { name: 'Monthly revenue gained momentum in Q2' }),
    ).toBeTruthy();
    expect(screen.getByText('Generated locally — no credits used.')).toBeTruthy();
  });

  it('supports result tabs and copy confirmation', async () => {
    const user = userEvent.setup();
    renderRoute('/app/playground');
    await user.click(screen.getByRole('button', { name: 'Generate chart' }));
    await user.click(screen.getByRole('tab', { name: 'Response' }));
    expect(screen.getByTestId('result-code').textContent).toContain('embed_url');
    await user.click(screen.getByRole('button', { name: 'Copy spec' }));
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();
  });

  it('keeps fixture API keys show-once and only stores an opted-in live key in session', async () => {
    const user = userEvent.setup();
    renderRoute('/app/api-keys');
    await user.click(screen.getByRole('button', { name: 'Create API key' }));
    expect(screen.getByText(/pl_live_fixture_/)).toBeTruthy();
    expect(localStorage.getItem('plotlume-api-key')).toBeNull();
    expect(sessionStorage.getItem('plotlume-api-key')).toBeNull();
  });

  it('visibly disables checkout in fixture billing', () => {
    renderRoute('/app/billing');
    expect(screen.getByText('Checkout is disabled in fixture preview.')).toBeTruthy();
    for (const button of screen.getAllByRole('button', { name: 'Buy credits' })) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    }
  });
});

describe('embed route', () => {
  it('renders a noindex fixture embed without dashboard navigation and changes theme', async () => {
    const user = userEvent.setup();
    renderRoute('/e/sample?theme=light');
    expect(
      await screen.findByRole('heading', { name: 'Revenue grew 38% as expansion accelerated' }),
    ).toBeTruthy();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex,nofollow',
    );
    expect(screen.queryByRole('link', { name: 'Playground' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Use dark theme' }));
    expect(screen.getByTestId('embed-root').getAttribute('data-theme')).toBe('dark');
  });
});
