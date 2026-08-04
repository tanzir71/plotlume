import { readFileSync } from 'node:fs';

import Ajv2020 from 'ajv/dist/2020.js';
import {
  apiErrorEnvelopeSchema,
  createChartRequestSchema,
  createChartResponseSchema,
  cssColorSchema,
  formatOptionsSchema,
  getChartResponseSchema,
  usageResponseSchema,
} from '../packages/contracts/src/index.js';
import * as chartOptions from '../packages/contracts/src/chart-options.js';
import { isCssColor } from '../packages/contracts/src/colors.js';
import { describe, expect, it } from 'vitest';

type JsonObject = Record<string, unknown>;

const document = JSON.parse(
  readFileSync(new URL('./plotlume.openapi.json', import.meta.url), 'utf8'),
) as JsonObject;

const components = object(document.components);
const schemas = object(components.schemas);
const sharedIntlLocaleValidator = (
  chartOptions as typeof chartOptions & { isValidIntlLocale?: (locale: string) => boolean }
).isValidIntlLocale;
const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addFormat('plotlume-css-color', { type: 'string', validate: isCssColor });
ajv.addFormat('plotlume-intl-locale', {
  type: 'string',
  validate: sharedIntlLocaleValidator ?? (() => true),
});
const validateChartSpec = ajv.compile({
  $ref: '#/components/schemas/ChartSpec',
  components: { schemas },
});

function object(value: unknown): JsonObject {
  expect(value).toBeTypeOf('object');
  expect(value).not.toBeNull();
  return value as JsonObject;
}

function operation(path: string, method: string): JsonObject {
  return object(object(object(document.paths)[path])[method]);
}

function responseExample(path: string, method: string, status: string): unknown {
  const response = object(object(operation(path, method).responses)[status]);
  return object(object(response.content)['application/json']).example;
}

describe('canonical Plotlume OpenAPI contract', () => {
  it('is OpenAPI 3.1 with bearer auth and stable operation ids', () => {
    expect(document.openapi).toBe('3.1.0');
    expect(object(document.info)).toMatchObject({ title: 'Plotlume API', version: '1.0.0' });
    expect(object(object(object(document.components).securitySchemes).bearerAuth)).toEqual({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'Plotlume API key',
    });

    const operations = [
      ['/v1/charts', 'post', 'createChart'],
      ['/v1/charts/{id}', 'get', 'getChart'],
      ['/v1/charts/{id}', 'delete', 'deleteChart'],
      ['/v1/usage', 'get', 'getUsage'],
    ] as const;
    for (const [path, method, operationId] of operations) {
      expect(operation(path, method).operationId).toBe(operationId);
      expect(operation(path, method).security).toEqual([{ bearerAuth: [] }]);
    }
  });

  it('documents the complete stable status surface', () => {
    expect(Object.keys(object(operation('/v1/charts', 'post').responses)).sort()).toEqual([
      '201',
      '400',
      '401',
      '402',
      '403',
      '429',
      '500',
      '502',
    ]);
    expect(Object.keys(object(operation('/v1/charts/{id}', 'get').responses)).sort()).toEqual([
      '200',
      '401',
      '403',
      '404',
      '500',
    ]);
    expect(Object.keys(object(operation('/v1/charts/{id}', 'delete').responses)).sort()).toEqual([
      '204',
      '401',
      '403',
      '404',
      '500',
    ]);
    expect(Object.keys(object(operation('/v1/usage', 'get').responses)).sort()).toEqual([
      '200',
      '401',
      '403',
      '404',
      '500',
    ]);
  });

  it('keeps documented examples executable against shared Zod contracts', () => {
    const requestBody = object(operation('/v1/charts', 'post').requestBody);
    const requestExample = object(object(requestBody.content)['application/json']).example;

    expect(createChartRequestSchema.safeParse(requestExample).success).toBe(true);
    expect(
      createChartResponseSchema.safeParse(responseExample('/v1/charts', 'post', '201')).success,
    ).toBe(true);
    expect(
      getChartResponseSchema.safeParse(responseExample('/v1/charts/{id}', 'get', '200')).success,
    ).toBe(true);
    expect(usageResponseSchema.safeParse(responseExample('/v1/usage', 'get', '200')).success).toBe(
      true,
    );
    const errorExample = object(object(object(document.components).examples).ApiError).value;
    expect(apiErrorEnvelopeSchema.safeParse(errorExample).success).toBe(true);
  });

  it('defines strict branches for every supported chart type', () => {
    expect(
      object(
        object((object(schemas.InputData).oneOf as Array<Record<string, unknown>>)[0]).properties,
      ).rows,
    ).toMatchObject({ minItems: 1, maxItems: 1_000 });
    expect(object(object(schemas.ChartSpecShape).properties).data).toMatchObject({
      minItems: 1,
      maxItems: 1_000,
    });
    expect(object(schemas.ChartSpec).oneOf).toEqual(
      [
        'KpiChartSpec',
        'TableChartSpec',
        'LineChartSpec',
        'AreaChartSpec',
        'BarChartSpec',
        'StackedBarChartSpec',
        'PieChartSpec',
        'DonutChartSpec',
        'ScatterChartSpec',
      ].map((name) => ({ $ref: `#/components/schemas/${name}` })),
    );

    const base = {
      version: '1',
      title: 'Example',
      description: 'Example chart',
      data: [
        { category: 'A', x: 1, y: 2 },
        { category: 'B', x: 2, y: 4 },
      ],
    };
    const series = [{ key: 'y', label: 'Value', color: 'rebeccapurple' }];
    const validCharts = [
      { ...base, type: 'kpi', valueKey: 'y' },
      { ...base, type: 'table' },
      { ...base, type: 'line', xKey: 'category', series },
      { ...base, type: 'area', xKey: 'category', series },
      { ...base, type: 'bar', xKey: 'category', series },
      {
        ...base,
        type: 'stacked-bar',
        xKey: 'category',
        series: [{ key: 'y', label: 'Value', stackId: 'total' }],
      },
      { ...base, type: 'pie', categoryKey: 'category', valueKey: 'y' },
      { ...base, type: 'donut', categoryKey: 'category', valueKey: 'y' },
      { ...base, type: 'scatter', xKey: 'x', series },
    ];
    for (const chart of validCharts) {
      expect(validateChartSpec(chart), ajv.errorsText(validateChartSpec.errors)).toBe(true);
    }

    const invalidCharts = [
      { ...base, type: 'line' },
      {
        ...base,
        type: 'stacked-bar',
        xKey: 'category',
        series: [{ key: 'y', label: 'Value' }],
      },
      { ...base, type: 'table', unexpected: true },
      {
        ...base,
        type: 'line',
        xKey: 'category',
        series: [{ key: 'y', label: 'Value', color: 'url(javascript:alert(1))' }],
      },
      { ...base, type: 'bar', xKey: 'category', series, axis: { x: { show: 'yes' } } },
      { ...base, type: 'area', xKey: 'category', series, legend: { show: true } },
      {
        ...base,
        type: 'scatter',
        xKey: 'x',
        series,
        format: { value: { style: 'currency' } },
      },
    ];
    for (const chart of invalidCharts) {
      expect(validateChartSpec(chart), JSON.stringify(chart)).toBe(false);
    }
  });

  it('binds CSS colors and Intl locales to shared semantic validators', () => {
    expect(sharedIntlLocaleValidator).toBeTypeOf('function');
    expect(object(document['x-plotlume-formats'])).toMatchObject({
      'plotlume-css-color': expect.any(String),
      'plotlume-intl-locale': expect.any(String),
    });
    expect(object(schemas.CssColor).format).toBe('plotlume-css-color');
    expect(object(object(object(schemas.FormatOptions).properties).locale).format).toBe(
      'plotlume-intl-locale',
    );

    const base = {
      version: '1',
      type: 'line',
      title: 'Semantic parity',
      description: 'Semantic parity chart',
      data: [{ category: 'A', value: 1 }],
      xKey: 'category',
    };
    for (const color of [
      '#087f8c',
      'rebeccapurple',
      'rgb(255 0 1 / 50%)',
      'rgb(256 0 0)',
      'hsl(0 101% 50%)',
      'oklch(101% 0.1 30)',
      'rgba(0, 0, 0, 1.1)',
    ]) {
      const runtime = cssColorSchema.safeParse(color).success;
      const documented = validateChartSpec({
        ...base,
        series: [{ key: 'value', label: 'Value', color }],
      });
      expect(documented, `${color}: ${ajv.errorsText(validateChartSpec.errors)}`).toBe(runtime);
    }

    for (const locale of ['en-US', 'zh-Hant-TW', 'en-US-US']) {
      const runtime = formatOptionsSchema.safeParse({ locale }).success;
      const documented = validateChartSpec({
        ...base,
        series: [{ key: 'value', label: 'Value' }],
        format: { locale },
      });
      expect(documented, `${locale}: ${ajv.errorsText(validateChartSpec.errors)}`).toBe(runtime);
    }
  });

  it('matches runtime minimum/maximum fraction digit ordering', () => {
    const base = {
      version: '1',
      type: 'line',
      title: 'Fraction parity',
      description: 'Fraction parity chart',
      data: [{ category: 'A', value: 1 }],
      xKey: 'category',
      series: [{ key: 'value', label: 'Value' }],
    };
    for (const [minimumFractionDigits, maximumFractionDigits] of [
      [0, 0],
      [1, 20],
      [20, 20],
      [1, 0],
      [5, 4],
      [20, 19],
    ]) {
      const value = { minimumFractionDigits, maximumFractionDigits };
      const runtime = formatOptionsSchema.safeParse({ value }).success;
      const documented = validateChartSpec({ ...base, format: { value } });
      expect(
        documented,
        `${minimumFractionDigits}/${maximumFractionDigits}: ${ajv.errorsText(validateChartSpec.errors)}`,
      ).toBe(runtime);
    }
  });
});
