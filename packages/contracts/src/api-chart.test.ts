import { describe, expect, it } from 'vitest';

import * as publicContracts from './index';

const contracts = publicContracts as Record<string, { parse: (value: unknown) => unknown }>;

const validRows = [
  { month: '2026-01', revenue: 12, target: 10 },
  { month: '2026-02', revenue: 15, target: 14 },
];

const baseSpec = {
  version: '1',
  title: 'Monthly revenue',
  description: 'Revenue by month',
  data: validRows,
};

describe('CreateChartRequest', () => {
  it('trims prompts and defaults to flash mode', () => {
    expect(
      contracts.createChartRequestSchema.parse({
        prompt: '  Show monthly revenue  ',
        data: { format: 'json', rows: validRows },
      }),
    ).toMatchObject({ prompt: 'Show monthly revenue', mode: 'flash' });
  });

  it('rejects empty, oversized, and unknown request fields', () => {
    const schema = contracts.createChartRequestSchema;
    expect(() =>
      schema.parse({ prompt: '   ', data: { format: 'json', rows: validRows } }),
    ).toThrow();
    expect(() =>
      schema.parse({ prompt: 'x'.repeat(1001), data: { format: 'json', rows: validRows } }),
    ).toThrow();
    expect(() =>
      schema.parse({
        prompt: 'Revenue',
        data: { format: 'json', rows: validRows },
        arbitrary: true,
      }),
    ).toThrow();
  });

  it('accepts only scalar finite JSON cells', () => {
    const schema = contracts.createChartRequestSchema;
    expect(() =>
      schema.parse({
        prompt: 'Nested',
        data: { format: 'json', rows: [{ bad: { nested: true } }] },
      }),
    ).toThrow();
    expect(() =>
      schema.parse({ prompt: 'Infinite', data: { format: 'json', rows: [{ bad: Infinity }] } }),
    ).toThrow();
  });

  it('accepts constrained theme tokens and rejects unsafe or arbitrary styling', () => {
    const schema = contracts.createChartRequestSchema;
    const request = {
      prompt: 'Revenue',
      data: { format: 'json', rows: validRows },
      theme: {
        mode: 'dark',
        accent: '#7c3aed',
        background: 'rgb(10 20 30)',
        foreground: 'white',
        grid: 'rgba(255, 255, 255, 0.2)',
        palette: ['#7c3aed', 'rebeccapurple'],
        font: 'geist',
        radius: 8,
      },
    };
    expect(schema.parse(request)).toMatchObject(request);
    expect(() => schema.parse({ ...request, theme: { ...request.theme, radius: 13 } })).toThrow();
    expect(() =>
      schema.parse({ ...request, theme: { ...request.theme, accent: 'url(javascript:alert(1))' } }),
    ).toThrow();
    expect(() =>
      schema.parse({ ...request, theme: { ...request.theme, accent: '#12345' } }),
    ).toThrow();
    expect(() =>
      schema.parse({ ...request, theme: { ...request.theme, onClick: 'steal()' } }),
    ).toThrow();
  });
});

describe('ChartSpecV1', () => {
  it.each([
    { type: 'kpi', valueKey: 'revenue' },
    { type: 'table' },
    { type: 'line', xKey: 'month', series: [{ key: 'revenue', label: 'Revenue' }] },
    { type: 'area', xKey: 'month', series: [{ key: 'revenue', label: 'Revenue' }] },
    { type: 'bar', xKey: 'month', series: [{ key: 'revenue', label: 'Revenue' }] },
    {
      type: 'stacked-bar',
      xKey: 'month',
      series: [
        { key: 'revenue', label: 'Revenue', stackId: 'total' },
        { key: 'target', label: 'Target', stackId: 'total' },
      ],
    },
    { type: 'pie', categoryKey: 'month', valueKey: 'revenue' },
    { type: 'donut', categoryKey: 'month', valueKey: 'revenue' },
    { type: 'scatter', xKey: 'revenue', series: [{ key: 'target', label: 'Target' }] },
  ])('accepts a renderable $type spec', (specific) => {
    expect(contracts.chartSpecV1Schema.parse({ ...baseSpec, ...specific })).toMatchObject(specific);
  });

  it.each([
    { type: 'kpi' },
    { type: 'line', series: [{ key: 'revenue', label: 'Revenue' }] },
    { type: 'area', xKey: 'month' },
    { type: 'bar', xKey: 'month', series: [] },
    {
      type: 'stacked-bar',
      xKey: 'month',
      series: [{ key: 'revenue', label: 'Revenue' }],
    },
    { type: 'pie', categoryKey: 'month' },
    { type: 'donut', valueKey: 'revenue' },
    { type: 'scatter', xKey: 'revenue' },
  ])('rejects an incomplete $type spec', (specific) => {
    expect(() => contracts.chartSpecV1Schema.parse({ ...baseSpec, ...specific })).toThrow();
  });

  it('rejects missing data keys, nonnumeric plotted values, and arbitrary Recharts props', () => {
    const schema = contracts.chartSpecV1Schema;
    expect(() =>
      schema.parse({
        ...baseSpec,
        type: 'line',
        xKey: 'missing',
        series: [{ key: 'revenue', label: 'Revenue' }],
      }),
    ).toThrow();
    expect(() =>
      schema.parse({
        ...baseSpec,
        data: [{ month: 'Jan', revenue: 'not a number' }],
        type: 'line',
        xKey: 'month',
        series: [{ key: 'revenue', label: 'Revenue' }],
      }),
    ).toThrow();
    expect(() =>
      schema.parse({
        ...baseSpec,
        type: 'bar',
        xKey: 'month',
        series: [{ key: 'revenue', label: 'Revenue', shape: '<script />' }],
      }),
    ).toThrow();
  });

  it('rejects reserved chart data keys and more than 50 distinct columns', () => {
    const reserved = JSON.parse('{"constructor":"unsafe"}') as Record<string, unknown>;
    expect(() =>
      contracts.chartSpecV1Schema.parse({ ...baseSpec, type: 'table', data: [reserved] }),
    ).toThrow(/reserved/i);

    const wide = Object.fromEntries(Array.from({ length: 51 }, (_, index) => [`c${index}`, index]));
    expect(() =>
      contracts.chartSpecV1Schema.parse({ ...baseSpec, type: 'table', data: [wide] }),
    ).toThrow(/50 columns/i);
  });

  it('constrains serializable axes, legends, and formats', () => {
    const value = {
      ...baseSpec,
      type: 'line',
      xKey: 'month',
      series: [{ key: 'revenue', label: 'Revenue', color: '#7c3aed' }],
      axis: {
        x: { label: 'Month', scale: 'band', showGrid: false },
        y: { label: 'USD', scale: 'linear', min: 0 },
      },
      legend: { show: true, position: 'bottom' },
      format: {
        locale: 'en-US',
        value: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
      },
    };
    expect(contracts.chartSpecV1Schema.parse(value)).toMatchObject(value);
    expect(() =>
      contracts.chartSpecV1Schema.parse({
        ...value,
        legend: { ...value.legend, content: () => null },
      }),
    ).toThrow();
  });
});

describe('response and errors', () => {
  it('represents a refund-driven negative balance while keeping reservations nonnegative', () => {
    expect(
      contracts.usageResponseSchema.parse({
        credits: -250,
        reservedCredits: 0,
        totalCreditsCharged: 100,
        generations: 10,
      }),
    ).toMatchObject({ credits: -250, reservedCredits: 0 });
    expect(() =>
      contracts.usageResponseSchema.parse({
        credits: 1,
        reservedCredits: -1,
        totalCreditsCharged: 0,
        generations: 0,
      }),
    ).toThrow();
  });

  it('validates the approved ready response shape', () => {
    const response = {
      id: 'chart_123',
      status: 'ready',
      chart: {
        ...baseSpec,
        type: 'line',
        xKey: 'month',
        series: [{ key: 'revenue', label: 'Revenue' }],
      },
      card: { title: 'Revenue rises', summary: 'Revenue improved.', findings: ['Up 25%'] },
      embed_url: 'https://plotlume.example/embed/chart_123',
      credits: { charged: 1, balance: 99 },
    };
    expect(contracts.createChartResponseSchema.parse(response)).toEqual(response);
    expect(() =>
      contracts.createChartResponseSchema.parse({
        ...response,
        embed_url: 'http://insecure.example',
      }),
    ).toThrow();
    expect(() =>
      contracts.createChartResponseSchema.parse({
        ...response,
        card: { ...response.card, findings: [] },
      }),
    ).toThrow();
  });

  it('provides a stable strict API error envelope', () => {
    const error = {
      error: {
        code: 'validation_error',
        message: 'Duplicate CSV header',
        requestId: 'req_123',
        details: [{ path: 'data', message: 'Headers must be unique' }],
      },
    };
    expect(contracts.apiErrorEnvelopeSchema.parse(error)).toEqual(error);
    expect(
      contracts.apiErrorEnvelopeSchema.parse({
        error: { code: 'validation_error', message: 'Generation input exceeds the safe limit' },
      }),
    ).toEqual({
      error: { code: 'validation_error', message: 'Generation input exceeds the safe limit' },
    });
    expect(() =>
      contracts.apiErrorEnvelopeSchema.parse({ ...error, debuggingStack: 'secret' }),
    ).toThrow();
  });
});
