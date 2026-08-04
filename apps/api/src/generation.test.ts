import { describe, expect, it } from 'vitest';

import { CREDIT_RESERVATION_POLICY } from '@plotlume/contracts';

import {
  DeepSeekClient,
  GenerationError,
  generateChart,
  type ChatCompletionRequest,
} from './generation';

const validPlan = JSON.stringify({
  transform: {},
  chart: {
    version: '1',
    type: 'bar',
    title: 'Revenue',
    description: 'Revenue by month',
    xKey: 'month',
    series: [{ key: 'revenue', label: 'Revenue' }],
  },
});

const validCard = JSON.stringify({
  title: 'Revenue',
  summary: 'Revenue rose.',
  findings: ['March has the highest revenue at 30.'],
});

function scriptedClient(
  responses: Array<{ content: string; inputTokens: number; outputTokens: number } | Error>,
) {
  const calls: ChatCompletionRequest[] = [];
  return {
    calls,
    async complete(request: ChatCompletionRequest) {
      calls.push(request);
      const response = responses.shift();
      if (!response) throw new Error('Unexpected call');
      if (response instanceof Error) throw response;
      return response;
    },
  };
}

describe('generation pipeline', () => {
  it('uses flash non-thinking JSON mode and deterministic server-side transforms', async () => {
    const client = scriptedClient([
      { content: validPlan, inputTokens: 10, outputTokens: 20 },
      { content: validCard, inputTokens: 30, outputTokens: 40 },
    ]);

    const generated = await generateChart(client, {
      mode: 'flash',
      prompt: 'Make a revenue chart',
      rows: [
        { month: 'Jan', revenue: 10 },
        { month: 'Mar', revenue: 30 },
      ],
      theme: undefined,
    });

    expect(generated.chart).toMatchObject({
      type: 'bar',
      data: [{ revenue: 10 }, { revenue: 30 }],
    });
    expect(generated.card.title).toBe('Revenue');
    expect(generated.usage).toEqual([
      { inputTokens: 10, outputTokens: 20 },
      { inputTokens: 30, outputTokens: 40 },
    ]);
    expect(client.calls).toHaveLength(2);
    expect(client.calls[0]).toMatchObject({
      model: 'deepseek-v4-flash',
      timeoutMs: 45_000,
      maxTokens: CREDIT_RESERVATION_POLICY.calls[0].outputTokens,
      thinking: { type: 'disabled' },
      responseFormat: { type: 'json_object' },
    });
    expect(client.calls[1]?.maxTokens).toBe(CREDIT_RESERVATION_POLICY.calls[1].outputTokens);
    expect(client.calls[0]?.messages[0]?.content).toContain('JSON');
  });

  it('uses pro high thinking with the longer timeout', async () => {
    const client = scriptedClient([
      { content: validPlan, inputTokens: 1, outputTokens: 1 },
      { content: validCard, inputTokens: 1, outputTokens: 1 },
    ]);

    await generateChart(client, {
      mode: 'pro',
      prompt: 'Analyze revenue',
      rows: [{ month: 'Jan', revenue: 10 }],
      theme: undefined,
    });

    expect(client.calls.every((call) => call.model === 'deepseek-v4-pro')).toBe(true);
    expect(client.calls.every((call) => call.timeoutMs === 120_000)).toBe(true);
    expect(client.calls.every((call) => call.thinking.type === 'enabled')).toBe(true);
    expect(client.calls.every((call) => call.reasoningEffort === 'high')).toBe(true);
  });

  it('shares one repair call across invalid plan and card responses', async () => {
    const client = scriptedClient([
      { content: '', inputTokens: 2, outputTokens: 0 },
      { content: validPlan, inputTokens: 3, outputTokens: 4 },
      { content: '{"title":"missing fields"}', inputTokens: 5, outputTokens: 6 },
    ]);

    const failure = await generateChart(client, {
      mode: 'flash',
      prompt: 'Make it',
      rows: [{ month: 'Jan', revenue: 10 }],
      theme: undefined,
    }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(GenerationError);
    expect((failure as GenerationError).usage).toEqual([
      { inputTokens: 2, outputTokens: 0 },
      { inputTokens: 3, outputTokens: 4 },
      { inputTokens: 5, outputTokens: 6 },
    ]);
    expect(client.calls).toHaveLength(3);
    expect(client.calls[1]?.messages[0]?.content).toContain('repair');
    expect(client.calls[1]?.maxTokens).toBe(CREDIT_RESERVATION_POLICY.calls[2].outputTokens);
  });

  it('repairs one invalid card and bills usage from all three successful calls', async () => {
    const client = scriptedClient([
      { content: validPlan, inputTokens: 1, outputTokens: 2 },
      { content: 'not JSON', inputTokens: 3, outputTokens: 4 },
      { content: validCard, inputTokens: 5, outputTokens: 6 },
    ]);

    const generated = await generateChart(client, {
      mode: 'flash',
      prompt: 'Make it',
      rows: [{ month: 'Jan', revenue: 10 }],
      theme: undefined,
    });

    expect(generated.usage).toEqual([
      { inputTokens: 1, outputTokens: 2 },
      { inputTokens: 3, outputTokens: 4 },
      { inputTokens: 5, outputTokens: 6 },
    ]);
    expect(client.calls).toHaveLength(3);
    expect(client.calls[2]?.maxTokens).toBe(CREDIT_RESERVATION_POLICY.calls[2].outputTokens);
  });

  it('persists deterministic transformed rows and gives only those rows to card generation', async () => {
    const aggregatedPlan = JSON.stringify({
      transform: {
        groupBy: ['month'],
        aggregates: [{ operation: 'sum', column: 'revenue', as: 'total_revenue' }],
      },
      chart: {
        version: '1',
        type: 'bar',
        title: 'Revenue',
        description: 'Aggregated revenue',
        xKey: 'month',
        series: [{ key: 'total_revenue', label: 'Revenue' }],
      },
    });
    const client = scriptedClient([
      { content: aggregatedPlan, inputTokens: 1, outputTokens: 1 },
      { content: validCard, inputTokens: 1, outputTokens: 1 },
    ]);

    const generated = await generateChart(client, {
      mode: 'flash',
      prompt: 'Aggregate',
      rows: [
        { month: 'Jan', revenue: 10, raw_note: 'PRIVATE_RAW_A' },
        { month: 'Jan', revenue: 20, raw_note: 'PRIVATE_RAW_B' },
      ],
      theme: undefined,
    });

    expect(generated.chart.data).toEqual([{ month: 'Jan', total_revenue: 30 }]);
    expect(client.calls[1]?.messages[1]?.content).not.toContain('PRIVATE_RAW_A');
    expect(client.calls[1]?.messages[1]?.content).toContain('total_revenue');
  });

  it('sends the output cap to DeepSeek as max_tokens', async () => {
    let upstreamBody: Record<string, unknown> | undefined;
    const fetcher = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      upstreamBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({
        choices: [{ message: { content: '{}' } }],
        usage: { prompt_tokens: 1, completion_tokens: 1 },
      });
    }) as typeof fetch;
    const client = new DeepSeekClient('secret', 'https://deepseek.test', fetcher);

    await client.complete({
      model: 'deepseek-v4-flash',
      messages: [{ role: 'user', content: 'JSON' }],
      responseFormat: { type: 'json_object' },
      thinking: { type: 'disabled' },
      timeoutMs: 45_000,
      maxTokens: 321,
    });

    expect(upstreamBody?.max_tokens).toBe(321);
  });

  it.each([
    ['negative prompt_tokens', { prompt_tokens: -1, completion_tokens: 0 }],
    ['negative completion_tokens', { prompt_tokens: 0, completion_tokens: -1 }],
    ['unsafe prompt_tokens', { prompt_tokens: Number.MAX_SAFE_INTEGER + 1, completion_tokens: 0 }],
    [
      'unsafe completion_tokens',
      { prompt_tokens: 0, completion_tokens: Number.MAX_SAFE_INTEGER + 1 },
    ],
  ])('rejects %s at the DeepSeek boundary', async (_name, usage) => {
    const fetcher = (async () =>
      Response.json({ choices: [{ message: { content: '{}' } }], usage })) as typeof fetch;
    const client = new DeepSeekClient('secret', 'https://deepseek.test', fetcher);

    await expect(
      client.complete({
        model: 'deepseek-v4-flash',
        messages: [{ role: 'user', content: 'JSON' }],
        responseFormat: { type: 'json_object' },
        thinking: { type: 'disabled' },
        timeoutMs: 45_000,
        maxTokens: 321,
      }),
    ).rejects.toBeInstanceOf(GenerationError);
  });
});
