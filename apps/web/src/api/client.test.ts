import type { CreateChartRequest, CreateChartResponse } from '@plotlume/contracts';
import { describe, expect, it, vi } from 'vitest';

import {
  bootstrapAccount,
  createApiKey,
  createChart,
  deleteChart,
  getChart,
  getUsage,
  listApiKeys,
  parseChartInput,
  revokeApiKey,
  sanitizeApiError,
} from './client';

const response: CreateChartResponse = {
  id: 'chart_1',
  status: 'ready',
  chart: {
    version: '1',
    type: 'line',
    title: 'Live chart title',
    description: 'Live chart description',
    data: [{ month: 'Jan', revenue: 42 }],
    xKey: 'month',
    series: [{ key: 'revenue', label: 'Revenue' }],
  },
  card: {
    title: 'Live insight title',
    summary: 'Live summary.',
    findings: ['Live finding.'],
  },
  embed_url: 'https://plotlume.com/e/live-chart',
  credits: { charged: 1, balance: 49 },
};

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('web API client', () => {
  it('posts the exact CreateChartRequest with only API-key bearer authentication', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(response, 201));
    const request: CreateChartRequest = {
      prompt: 'Chart revenue',
      mode: 'flash',
      data: { format: 'json', rows: [{ month: 'Jan', revenue: 42 }] },
    };

    await expect(
      createChart({ apiBaseUrl: 'https://api.example', apiKey: 'pl_live_once' }, request, fetcher),
    ).resolves.toEqual(response);
    expect(fetcher).toHaveBeenCalledWith('https://api.example/v1/charts', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer pl_live_once',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
    expect(JSON.stringify(fetcher.mock.calls[0])).not.toContain('X-Plotlume-Key');
  });

  it('rejects an invalid CreateChartResponse', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ id: 'not-enough' }));
    await expect(
      createChart(
        { apiBaseUrl: 'https://api.example', apiKey: 'pl_live_once' },
        { prompt: 'Chart', mode: 'flash', data: { format: 'csv', content: 'x,y\n1,2' } },
        fetcher,
      ),
    ).rejects.toThrow('Invalid chart response');
  });

  it('extracts concept JSON wrapper rows and builds CSV input explicitly', () => {
    expect(parseChartInput('json', '{"data":[{"month":"Jan","revenue":42}]}')).toEqual({
      format: 'json',
      rows: [{ month: 'Jan', revenue: 42 }],
    });
    expect(parseChartInput('csv', 'month,revenue\nJan,42')).toEqual({
      format: 'csv',
      content: 'month,revenue\nJan,42',
    });
    expect(() => parseChartInput('json', '{"data":"not rows"}')).toThrow('JSON data');
  });

  it('uses Clerk bearer tokens only for focused internal account and key methods', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ id: 'acct', credits: 50, reservedCredits: 0 }))
      .mockResolvedValueOnce(jsonResponse({ keys: [] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            id: 'key_1',
            prefix: 'pl_live_abc',
            label: 'Production',
            createdAt: 1,
            key: 'pl_live_raw',
          },
          201,
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await bootstrapAccount('https://api.example', 'clerk-token', fetcher);
    await listApiKeys('https://api.example', 'clerk-token', fetcher);
    await createApiKey('https://api.example', 'clerk-token', 'Production', fetcher);
    await revokeApiKey('https://api.example', 'clerk-token', 'key_1', fetcher);

    expect(
      fetcher.mock.calls.map(([url, init]) => [
        url,
        init?.method ?? 'GET',
        (init?.headers as Record<string, string>)?.['Authorization'],
      ]),
    ).toEqual([
      ['https://api.example/internal/bootstrap', 'POST', 'Bearer clerk-token'],
      ['https://api.example/internal/api-keys', 'GET', 'Bearer clerk-token'],
      ['https://api.example/internal/api-keys', 'POST', 'Bearer clerk-token'],
      ['https://api.example/internal/api-keys/key_1', 'DELETE', 'Bearer clerk-token'],
    ]);
  });

  it('uses the API key for chart retrieval, deletion, and usage', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          id: 'chart_1',
          chart: response.chart,
          card: response.card,
          embed_url: response.embed_url,
          created_at: 1,
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse({ credits: 49, reservedCredits: 0, totalCreditsCharged: 1, generations: 1 }),
      );

    await getChart('https://api.example', 'pl_live_once', 'chart_1', fetcher);
    await deleteChart('https://api.example', 'pl_live_once', 'chart_1', fetcher);
    await getUsage('https://api.example', 'pl_live_once', fetcher);

    expect(
      fetcher.mock.calls.map(([url, init]) => [
        url,
        init?.method ?? 'GET',
        (init?.headers as Record<string, string>)?.['Authorization'],
      ]),
    ).toEqual([
      ['https://api.example/v1/charts/chart_1', 'GET', 'Bearer pl_live_once'],
      ['https://api.example/v1/charts/chart_1', 'DELETE', 'Bearer pl_live_once'],
      ['https://api.example/v1/usage', 'GET', 'Bearer pl_live_once'],
    ]);
  });

  it('does not leak secrets from API errors', () => {
    expect(sanitizeApiError('Request failed for Bearer pl_live_secret_value')).toBe(
      'The request could not be completed. Check your data and try again.',
    );
  });
});
