import { describe, expect, it, vi } from 'vitest';

import { createChart, sanitizeApiError } from './client';

describe('web API client', () => {
  it('posts a chart with the once-visible session key', async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ id: 'chart_1' }),
    });

    await expect(
      createChart(
        { apiBaseUrl: 'https://api.example', apiKey: 'pl_live_once', token: 'clerk_token' },
        { prompt: 'Chart revenue', format: 'json', data: '{"revenue": 2}', model: 'flash' },
        fetcher,
      ),
    ).resolves.toEqual({ id: 'chart_1' });
    expect(fetcher).toHaveBeenCalledWith(
      'https://api.example/v1/charts',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer clerk_token',
          'X-Plotlume-Key': 'pl_live_once',
        }),
      }),
    );
  });

  it('does not leak secrets from API errors', () => {
    expect(sanitizeApiError('Request failed for Bearer pl_live_secret_value')).toBe(
      'The request could not be completed. Check your data and try again.',
    );
  });
});
