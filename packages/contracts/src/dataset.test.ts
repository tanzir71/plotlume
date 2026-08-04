import { describe, expect, it } from 'vitest';

import * as publicContracts from './index';

const contracts = publicContracts as Record<string, unknown>;
const normalizeDataset = contracts.normalizeDataset as (input: unknown) => {
  rows: Record<string, unknown>[];
  metadata: Record<string, unknown>;
};

describe('normalizeDataset JSON', () => {
  it('publishes the CPU-gated dataset ceiling', () => {
    expect(contracts.MAX_DATASET_BYTES).toBe(128 * 1_024);
    expect(contracts.MAX_DATASET_ROWS).toBe(1_000);
  });

  it('normalizes scalar rows and reports deterministic metadata', () => {
    const result = normalizeDataset({
      format: 'json',
      rows: [
        { region: 'North', revenue: 12, active: true },
        { region: 'South', revenue: null, target: 10 },
      ],
    });
    expect(result).toEqual({
      rows: [
        { region: 'North', revenue: 12, active: true },
        { region: 'South', revenue: null, target: 10 },
      ],
      metadata: {
        rowCount: 2,
        columnCount: 4,
        byteSize: new TextEncoder().encode(
          JSON.stringify([
            { region: 'North', revenue: 12, active: true },
            { region: 'South', revenue: null, target: 10 },
          ]),
        ).byteLength,
        columns: ['region', 'revenue', 'active', 'target'],
      },
    });
  });

  it('rejects empty, oversized, wide, nested, and nonfinite JSON datasets', () => {
    expect(() => normalizeDataset({ format: 'json', rows: [] })).toThrow(/at least one row/i);
    expect(() =>
      normalizeDataset({
        format: 'json',
        rows: Array.from({ length: 1_001 }, (_, id) => ({ id })),
      }),
    ).toThrow(/1,000 rows/i);
    expect(() =>
      normalizeDataset({
        format: 'json',
        rows: [Object.fromEntries(Array.from({ length: 51 }, (_, index) => [`c${index}`, index]))],
      }),
    ).toThrow(/50 columns/i);
    expect(() => normalizeDataset({ format: 'json', rows: [{ nested: ['no'] }] })).toThrow();
    expect(() => normalizeDataset({ format: 'json', rows: [{ value: Number.NaN }] })).toThrow();
    expect(() =>
      normalizeDataset({ format: 'json', rows: [{ value: 'x'.repeat(128 * 1_024) }] }),
    ).toThrow(/128 KiB/i);
  });

  it.each(['__proto__', 'prototype', 'constructor'])('rejects reserved JSON row key %s', (key) => {
    const row = JSON.parse(`{"${key}":"unsafe","value":1}`) as Record<string, unknown>;
    expect(() => normalizeDataset({ format: 'json', rows: [row] })).toThrow(/reserved/i);
  });
});

describe('normalizeDataset CSV', () => {
  it('parses BOM, CRLF, quoted commas, doubled quotes, newlines, and scalar coercions', () => {
    const content =
      '\uFEFFname,amount,note,active,empty,quoted_amount\r\n' +
      '"North, Inc",12,"said ""hi""",true,,"12"\r\n' +
      '"Multi\nline",1.5,text,false,,""\r\n';
    const result = normalizeDataset({ format: 'csv', content });
    expect(result.rows).toEqual([
      {
        name: 'North, Inc',
        amount: 12,
        note: 'said "hi"',
        active: true,
        empty: null,
        quoted_amount: '12',
      },
      {
        name: 'Multi\nline',
        amount: 1.5,
        note: 'text',
        active: false,
        empty: null,
        quoted_amount: '',
      },
    ]);
    expect(result.metadata).toEqual({
      rowCount: 2,
      columnCount: 6,
      byteSize: new TextEncoder().encode(content).byteLength,
      columns: ['name', 'amount', 'note', 'active', 'empty', 'quoted_amount'],
    });
  });

  it('accepts LF records and preserves quoted booleans and empty cells as strings', () => {
    expect(
      normalizeDataset({ format: 'csv', content: 'value,other\n"true",""\nfalse,' }).rows,
    ).toEqual([
      { value: 'true', other: '' },
      { value: false, other: null },
    ]);
  });

  it.each([
    ['', /empty/i],
    ['a,a\n1,2', /duplicate/i],
    ['a, \n1,2', /blank/i],
    ['a,b\n1', /ragged/i],
    ['a,b\n1,2,3', /ragged/i],
    ['a\n"unterminated', /quote/i],
    ['a\n1e999', /finite/i],
  ])('rejects malformed CSV %#', (content, message) => {
    expect(() => normalizeDataset({ format: 'csv', content })).toThrow(message);
  });

  it('enforces CSV row, column, and UTF-8 byte limits before unbounded work', () => {
    const excessiveRows = ['id', ...Array.from({ length: 1_001 }, (_, id) => String(id))].join(
      '\n',
    );
    expect(() => normalizeDataset({ format: 'csv', content: excessiveRows })).toThrow(
      /1,000 rows/i,
    );

    const excessiveColumns = Array.from({ length: 51 }, (_, index) => `c${index}`).join(',');
    expect(() => normalizeDataset({ format: 'csv', content: excessiveColumns })).toThrow(
      /50 columns/i,
    );

    const excessiveBytes = `value\n${'é'.repeat(65_537)}`;
    expect(() => normalizeDataset({ format: 'csv', content: excessiveBytes })).toThrow(/128 KiB/i);
  });

  it.each(['__proto__', 'prototype', 'constructor'])('rejects reserved CSV header %s', (header) => {
    expect(() => normalizeDataset({ format: 'csv', content: `${header},value\nunsafe,1` })).toThrow(
      /reserved/i,
    );
  });
});
