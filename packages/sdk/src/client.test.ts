import { afterEach, describe, expect, it, vi } from 'vitest';

import { Plotlume, PlotlumeError } from './index.js';

const chart = {
  version: '1',
  type: 'line',
  title: 'Monthly revenue',
  description: 'Revenue by month',
  data: [
    { month: 'Jan', revenue: 10 },
    { month: 'Feb', revenue: 14 },
  ],
  xKey: 'month',
  series: [{ key: 'revenue', label: 'Revenue' }],
};

const card = {
  title: 'Revenue increased',
  summary: 'Revenue rose between January and February.',
  findings: ['February revenue was 40% higher than January.'],
};

const createResponse = {
  id: 'chart_123',
  status: 'ready',
  chart,
  card,
  embed_url: 'https://app.plotlume.com/e/public_123',
  credits: { charged: 1, balance: 99 },
};

const getResponse = {
  id: 'chart_123',
  chart,
  card,
  theme: null,
  embed_url: 'https://app.plotlume.com/e/public_123',
  created_at: 1_787_050_800_000,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clientWith(fetchMock: ReturnType<typeof vi.fn>, options: Record<string, unknown> = {}) {
  return new Plotlume({
    apiKey: 'sk_live_test',
    apiBaseUrl: 'https://api.plotlume.test/',
    fetch: fetchMock as unknown as typeof fetch,
    ...options,
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Plotlume SDK client', () => {
  it('calls every endpoint with bearer auth and validates successful responses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(createResponse, 201))
      .mockResolvedValueOnce(jsonResponse(getResponse))
      .mockResolvedValueOnce(
        jsonResponse({
          credits: 99,
          reservedCredits: 0,
          totalCreditsCharged: 1,
          generations: 1,
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const client = clientWith(fetchMock);
    const input = {
      prompt: 'Plot monthly revenue',
      mode: 'flash' as const,
      data: { format: 'json' as const, rows: [{ month: 'Jan', revenue: 10 }] },
    };

    await expect(client.createChart(input)).resolves.toEqual(createResponse);
    await expect(client.getChart('chart/with space')).resolves.toEqual(getResponse);
    await expect(client.getUsage()).resolves.toMatchObject({ credits: 99, generations: 1 });
    await expect(client.deleteChart('chart_123')).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      'https://api.plotlume.test/v1/charts',
      'https://api.plotlume.test/v1/charts/chart%2Fwith%20space',
      'https://api.plotlume.test/v1/usage',
      'https://api.plotlume.test/v1/charts/chart_123',
    ]);
    const createInit = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(createInit).toMatchObject({ method: 'POST', body: JSON.stringify(input) });
    expect(new Headers(createInit.headers).get('authorization')).toBe('Bearer sk_live_test');
    expect(new Headers(createInit.headers).get('content-type')).toBe('application/json');
    expect((fetchMock.mock.calls[3]?.[1] as RequestInit).method).toBe('DELETE');
  });

  it('exposes chart and usage namespace methods', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(createResponse, 201))
      .mockResolvedValueOnce(jsonResponse(getResponse))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse({
          credits: 99,
          reservedCredits: 0,
          totalCreditsCharged: 1,
          generations: 1,
        }),
      );
    const client = clientWith(fetchMock);
    const input = {
      prompt: 'Plot monthly revenue',
      data: { format: 'json' as const, rows: [{ month: 'Jan', revenue: 10 }] },
    };

    await expect(client.charts.create(input)).resolves.toEqual(createResponse);
    await expect(client.charts.get('chart_123')).resolves.toEqual(getResponse);
    await expect(client.charts.delete('chart_123')).resolves.toBeUndefined();
    await expect(client.usage.get()).resolves.toMatchObject({ credits: 99 });
  });

  it('rejects an invalid create input before making a request', async () => {
    const fetchMock = vi.fn();
    const error = await clientWith(fetchMock)
      .charts.create({
        prompt: '',
        data: { format: 'json', rows: [] },
      })
      .catch((reason: unknown) => reason);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({ code: 'validation_error' });
  });

  it('rejects empty JSON rows with a valid prompt before making a request', async () => {
    const fetchMock = vi.fn();
    const error = await clientWith(fetchMock)
      .createChart({
        prompt: 'Plot the supplied data',
        data: { format: 'json', rows: [] },
      })
      .catch((reason: unknown) => reason);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({ code: 'validation_error' });
  });

  it('rejects empty CSV with a valid prompt before making a request', async () => {
    const fetchMock = vi.fn();
    const error = await clientWith(fetchMock)
      .createChart({
        prompt: 'Plot the supplied data',
        data: { format: 'csv', content: '' },
      })
      .catch((reason: unknown) => reason);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({ code: 'validation_error' });
  });

  it.each([
    [
      'row limit',
      { format: 'json', rows: Array.from({ length: 1_001 }, (_, index) => ({ index })) },
    ],
    ['byte limit', { format: 'json', rows: [{ value: 'x'.repeat(128 * 1_024) }] }],
    [
      'column limit',
      {
        format: 'json',
        rows: [Object.fromEntries(Array.from({ length: 51 }, (_, index) => [`c${index}`, index]))],
      },
    ],
    ['finite scalar constraint', { format: 'json', rows: [{ value: Number.NaN }] }],
    ['CSV shape constraint', { format: 'csv', content: 'first,second\nonly-one' }],
  ])('rejects the shared dataset %s before making a request', async (_label, data) => {
    const fetchMock = vi.fn();
    const error = await clientWith(fetchMock)
      .createChart({ prompt: 'Plot the supplied data', data } as never)
      .catch((reason: unknown) => reason);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({ code: 'validation_error' });
  });

  it('throws a typed PlotlumeError for validated API errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'insufficient_credits',
            message: 'Insufficient credits',
            requestId: 'req_123',
            details: [{ path: 'credits', message: 'Buy another credit pack' }],
          },
        },
        402,
      ),
    );

    const error = await clientWith(fetchMock)
      .createChart({
        prompt: 'Plot revenue',
        data: { format: 'json', rows: [{ revenue: 10 }] },
      })
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({
      code: 'insufficient_credits',
      message: 'Insufficient credits',
      status: 402,
      requestId: 'req_123',
      details: [{ path: 'credits', message: 'Buy another credit pack' }],
    });
  });

  it.each([
    ['malformed JSON', new Response('{', { status: 200 })],
    ['a malformed success payload', jsonResponse({ id: 'chart_123' })],
  ])('rejects %s as an invalid response', async (_label, response) => {
    const error = await clientWith(vi.fn().mockResolvedValue(response))
      .getUsage()
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({ code: 'invalid_response', status: 200 });
  });

  it('provides a safe fallback for an unstructured non-2xx response', async () => {
    const error = await clientWith(
      vi.fn().mockResolvedValue(new Response('gateway unavailable', { status: 503 })),
    )
      .getUsage()
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(PlotlumeError);
    expect(error).toMatchObject({
      code: 'internal_error',
      message: 'Plotlume API request failed with status 503',
      status: 503,
    });
  });

  it('composes a caller AbortSignal into the request', async () => {
    const caller = new AbortController();
    const fetchMock = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
      });
    });
    const pending = clientWith(fetchMock).getUsage({ signal: caller.signal });
    caller.abort(new DOMException('Cancelled by caller', 'AbortError'));

    const error = await pending.catch((reason: unknown) => reason);
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).signal).not.toBe(caller.signal);
    expect(error).toMatchObject({ code: 'request_aborted' });
  });

  it('aborts requests after the configured timeout', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
      });
    });
    const pending = clientWith(fetchMock, { timeoutMs: 25 }).getUsage();
    const rejection = pending.catch((reason: unknown) => reason);
    await vi.advanceTimersByTimeAsync(25);

    await expect(rejection).resolves.toMatchObject({ code: 'request_timeout' });
  });

  it('blocks secret API keys in browsers unless explicitly opted in', () => {
    vi.stubGlobal('window', {});

    expect(() => clientWith(vi.fn())).toThrow(/dangerouslyAllowBrowser/);
    expect(() => clientWith(vi.fn(), { dangerouslyAllowBrowser: true })).not.toThrow();
  });
});
