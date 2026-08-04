import { describe, expect, it } from 'vitest';

import { createChartRequestSchema } from './api.js';
import { scalarRowSchema } from './scalar.js';

describe('scalarRowSchema object safety', () => {
  it.each([
    ['Date', new Date()],
    ['Map', new Map([['value', 1]])],
    ['Set', new Set([1])],
    [
      'class instance',
      new (class Row {
        value = 1;
      })(),
    ],
  ])('rejects non-plain %s values', (_name, value) => {
    expect(scalarRowSchema.safeParse(value).success).toBe(false);
  });

  it('rejects objects with inherited enumerable state', () => {
    const row = Object.create({ inherited: 1 }) as Record<string, unknown>;
    row.value = 2;
    expect(scalarRowSchema.safeParse(row).success).toBe(false);
  });

  it('rejects accessors without invoking them', () => {
    let reads = 0;
    const row: Record<string, unknown> = {};
    Object.defineProperty(row, 'value', {
      enumerable: true,
      get() {
        reads += 1;
        return 1;
      },
    });
    expect(scalarRowSchema.safeParse(row).success).toBe(false);
    expect(reads).toBe(0);
  });

  it('rejects symbol and non-enumerable own properties', () => {
    const symbolRow: Record<PropertyKey, unknown> = { value: 1 };
    symbolRow[Symbol('hidden')] = 2;
    expect(scalarRowSchema.safeParse(symbolRow).success).toBe(false);

    const hiddenRow: Record<string, unknown> = { value: 1 };
    Object.defineProperty(hiddenRow, 'hidden', { enumerable: false, value: 2 });
    expect(scalarRowSchema.safeParse(hiddenRow).success).toBe(false);
  });

  it('accepts object literals and null-prototype rows as detached null-safe snapshots', () => {
    const literal = { value: 1, label: 'one' };
    const nullPrototype = Object.assign(Object.create(null) as Record<string, unknown>, {
      value: 2,
    });
    const parsedLiteral = scalarRowSchema.parse(literal);
    const parsedNullPrototype = scalarRowSchema.parse(nullPrototype);

    expect(parsedLiteral).toEqual(literal);
    expect(parsedNullPrototype).toEqual({ value: 2 });
    expect(parsedLiteral).not.toBe(literal);
    expect(parsedNullPrototype).not.toBe(nullPrototype);
    expect(Object.getPrototypeOf(parsedLiteral)).toBeNull();
    expect(Object.getPrototypeOf(parsedNullPrototype)).toBeNull();
  });

  it('prevents later input mutation from changing parsed request rows', () => {
    const row = { revenue: 10 };
    const parsed = createChartRequestSchema.parse({
      prompt: 'Revenue',
      data: { format: 'json', rows: [row] },
    });
    row.revenue = 99;

    expect(parsed.data).toMatchObject({ format: 'json', rows: [{ revenue: 10 }] });
    if (parsed.data.format === 'json') expect(parsed.data.rows[0]).not.toBe(row);
  });
});
