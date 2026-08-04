import { describe, expect, it } from 'vitest';

import {
  apiErrorEnvelopeSchema,
  getChartResponseSchema,
  publicChartResponseSchema,
  usageResponseSchema,
} from './index.js';

const chart = {
  version: '1' as const,
  type: 'line' as const,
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

const theme = {
  mode: 'dark' as const,
  accent: '#7c3aed',
  background: '#09090b',
  foreground: '#fafafa',
  grid: '#27272a',
  palette: ['#7c3aed', '#22d3ee'],
  font: 'geist' as const,
  radius: 8,
};

describe('public v1 response contracts', () => {
  it('validates full and nullable get-chart themes', () => {
    const response = {
      id: 'chart_123',
      chart,
      card,
      theme,
      embed_url: 'https://app.plotlume.com/e/public_123',
      created_at: 1_787_050_800_000,
    };

    expect(getChartResponseSchema.parse(response)).toEqual(response);
    expect(getChartResponseSchema.parse({ ...response, theme: null }).theme).toBeNull();
    expect(() => getChartResponseSchema.parse({ ...response, created_at: -1 })).toThrow();
    expect(() =>
      getChartResponseSchema.parse({ ...response, privateNote: 'do not expose' }),
    ).toThrow();
  });

  it('validates usage and public embed responses strictly', () => {
    const usage = {
      credits: 93,
      reservedCredits: 2,
      totalCreditsCharged: 7,
      generations: 5,
    };
    expect(usageResponseSchema.parse(usage)).toEqual(usage);
    expect(() => usageResponseSchema.parse({ ...usage, credits: 1.5 })).toThrow();

    const embed = { chart, card, theme: null };
    expect(publicChartResponseSchema.parse(embed)).toEqual(embed);
    expect(() => publicChartResponseSchema.parse({ ...embed, accountId: 'account_123' })).toThrow();
  });

  it('accepts only stable lowercase public error codes', () => {
    const error = {
      error: {
        code: 'validation_error',
        message: 'Invalid chart request',
        requestId: 'req_123',
        details: [{ path: 'data.rows', message: 'Expected at least one row' }],
      },
    };

    expect(apiErrorEnvelopeSchema.parse(error)).toEqual(error);
    expect(() =>
      apiErrorEnvelopeSchema.parse({
        error: { code: 'INVALID_REQUEST', message: 'Legacy internal code' },
      }),
    ).toThrow();
    expect(() =>
      apiErrorEnvelopeSchema.parse({
        error: { code: 'unknown_error', message: 'Unstable code' },
      }),
    ).toThrow();
  });
});
