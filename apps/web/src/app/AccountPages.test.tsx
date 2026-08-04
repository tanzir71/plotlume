import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthTokenContext } from '../auth/token';
import type { RuntimeConfig } from '../config/runtime';
import { ApiKeysPage, ChartsPage, UsagePage } from './AccountPages';

const config: RuntimeConfig = {
  previewMode: 'live',
  apiBaseUrl: 'https://api.example',
  billingEnabled: false,
  clerkPublishableKey: 'pk_test_configured',
  checkoutUrls: { starter: null, growth: null, scale: null },
};
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

describe('live account pages', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('bootstraps then lists, creates, shows once, and revokes Clerk-backed keys', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ id: 'acct', credits: 50, reservedCredits: 0 }))
      .mockResolvedValueOnce(
        json({
          keys: [
            {
              id: 'key_existing',
              prefix: 'pl_live_exist',
              label: 'Existing',
              createdAt: 1,
              revokedAt: null,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        json(
          {
            id: 'key_new',
            prefix: 'pl_live_new',
            label: 'Production',
            createdAt: 2,
            revokedAt: null,
            key: 'pl_live_raw_once',
          },
          201,
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(
      <AuthTokenContext value={async () => 'clerk-token'}>
        <ApiKeysPage config={config} />
      </AuthTokenContext>,
    );

    expect(await screen.findByText('pl_live_exist')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Create API key' }));
    expect(await screen.findByText('pl_live_raw_once')).toBeTruthy();
    expect(localStorage.getItem('plotlume-api-key')).toBeNull();
    await user.click(screen.getAllByRole('button', { name: 'Revoke' })[0]!);
    await screen.findByText('pl_live_new');
    expect(fetcher).toHaveBeenLastCalledWith(
      'https://api.example/internal/api-keys/key_existing',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('loads real usage only with the opted-in session API key', async () => {
    sessionStorage.setItem('plotlume-api-key', 'pl_live_session');
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          json({ credits: 37, reservedCredits: 2, totalCreditsCharged: 13, generations: 8 }),
        ),
    );
    render(<UsagePage config={config} />);
    expect(await screen.findByText('37 credits')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText('13')).toBeTruthy();
  });

  it('reads session history, refreshes, and deletes a live chart with the API key', async () => {
    sessionStorage.setItem('plotlume-api-key', 'pl_live_session');
    sessionStorage.setItem(
      'plotlume-chart-history',
      JSON.stringify([
        {
          id: 'chart_1',
          title: 'Session chart',
          type: 'bar',
          mode: 'flash',
          createdAt: 1,
          embedUrl: 'https://plotlume.com/e/one',
        },
      ]),
    );
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        json({
          id: 'chart_1',
          chart: {
            version: '1',
            type: 'bar',
            title: 'Refreshed spec',
            description: 'Description',
            data: [{ x: 'A', y: 1 }],
            xKey: 'x',
            series: [{ key: 'y', label: 'Y' }],
          },
          card: { title: 'Refreshed chart', summary: 'Summary.', findings: ['Finding.'] },
          embed_url: 'https://plotlume.com/e/one',
          created_at: 1,
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ChartsPage config={config} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Session chart')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Refresh Session chart' }));
    expect(await screen.findByText('Refreshed chart')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Delete Refreshed chart' }));
    expect(await screen.findByRole('heading', { name: 'No charts yet' })).toBeTruthy();
  });
});
