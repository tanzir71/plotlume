import type { CreateChartResponse } from '@plotlume/contracts';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RuntimeConfig } from '../config/runtime';
import { PlaygroundPage } from './PlaygroundPage';

const config: RuntimeConfig = {
  previewMode: 'live',
  apiBaseUrl: 'https://api.example',
  billingEnabled: false,
  clerkPublishableKey: null,
  checkoutUrls: { starter: null, growth: null, scale: null },
};

const liveResponse: CreateChartResponse = {
  id: 'chart_live',
  status: 'ready',
  chart: {
    version: '1',
    type: 'bar',
    title: 'Spec title',
    description: 'Live description',
    data: [{ month: 'Jan', revenue: 42 }],
    xKey: 'month',
    series: [{ key: 'revenue', label: 'Revenue' }],
  },
  card: {
    title: 'Live insight title',
    summary: 'Live summary.',
    findings: ['Live finding one.', 'Live finding two.'],
  },
  embed_url: 'https://plotlume.com/e/live-id',
  credits: { charged: 1, balance: 49 },
};

describe('PlaygroundPage live mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('renders the validated live response and appends safe session-only history', async () => {
    sessionStorage.setItem('plotlume-api-key', 'pl_live_session');
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(liveResponse), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PlaygroundPage config={config} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Generate chart' }));
    expect(await screen.findByRole('heading', { name: 'Live insight title' })).toBeTruthy();
    expect(screen.getByText('Live summary.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open embed' }).getAttribute('href')).toBe(
      'https://plotlume.com/e/live-id',
    );
    await user.click(screen.getByRole('tab', { name: 'Response' }));
    expect(screen.getByTestId('result-code').textContent).toContain('chart_live');
    const history = sessionStorage.getItem('plotlume-chart-history') ?? '';
    expect(history).toContain('Live insight title');
    expect(history).not.toContain('pl_live_session');
    expect(history).not.toContain('Live finding');
  });

  it('starts empty and fails closed when live API configuration is missing', async () => {
    sessionStorage.setItem('plotlume-api-key', 'pl_live_session');
    const fetcher = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PlaygroundPage config={{ ...config, apiBaseUrl: null }} />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole('heading', { name: 'Monthly revenue gained momentum in Q2' }),
    ).toBeNull();
    expect(screen.getByRole('heading', { name: 'Your chart will appear here' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Generate chart' }));
    expect(screen.getByRole('alert').textContent).toContain('API is not configured');
    expect(fetcher).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('heading', { name: 'Monthly revenue gained momentum in Q2' }),
    ).toBeNull();
  });

  it('does not reveal fixture output when a live API key is missing', async () => {
    const fetcher = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PlaygroundPage config={config} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Your chart will appear here' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Generate chart' }));
    expect(screen.getByRole('alert').textContent).toContain('API key');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
