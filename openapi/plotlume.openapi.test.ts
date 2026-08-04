import { readFileSync } from 'node:fs';

import {
  apiErrorEnvelopeSchema,
  createChartRequestSchema,
  createChartResponseSchema,
  getChartResponseSchema,
  usageResponseSchema,
} from '../packages/contracts/src/index.js';
import { describe, expect, it } from 'vitest';

type JsonObject = Record<string, unknown>;

const document = JSON.parse(
  readFileSync(new URL('./plotlume.openapi.json', import.meta.url), 'utf8'),
) as JsonObject;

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
});
