import { describe, expect, it } from 'vitest';

import * as publicContracts from './index';

const contracts = publicContracts as Record<string, unknown>;
const executeTransformPlan = contracts.executeTransformPlan as (
  rows: Record<string, string | number | boolean | null>[],
  plan: unknown,
) => Record<string, string | number | boolean | null>[];
const transformPlanSchema = contracts.transformPlanSchema as { parse: (value: unknown) => unknown };

const rows = [
  { id: 'n1', region: 'North', date: '2026-01-01T00:00:00Z', sales: 10, units: 2, label: 'Alpha' },
  { id: 'n2', region: 'North', date: '2026-01-15T00:00:00Z', sales: 30, units: 4, label: 'Beta' },
  { id: 's1', region: 'South', date: '2026-02-01T00:00:00Z', sales: 20, units: 5, label: 'Alpine' },
];

describe('transform filters', () => {
  it.each([
    ['eq', 'region', 'North', ['n1', 'n2']],
    ['neq', 'region', 'North', ['s1']],
    ['gt', 'sales', 10, ['n2', 's1']],
    ['gte', 'sales', 20, ['n2', 's1']],
    ['lt', 'sales', 20, ['n1']],
    ['lte', 'sales', 20, ['n1', 's1']],
    ['contains', 'label', 'Al', ['n1', 's1']],
    ['in', 'region', ['South', 'West'], ['s1']],
  ])('supports %s', (operator, column, value, expectedIds) => {
    const result = executeTransformPlan(rows, { filters: [{ column, operator, value }] });
    expect(result.map((row) => row.id)).toEqual(expectedIds);
  });
});

describe('date buckets and aggregates', () => {
  it.each([
    ['day', '2026-01-15T00:00:00.000Z'],
    ['week', '2026-01-12T00:00:00.000Z'],
    ['month', '2026-01-01T00:00:00.000Z'],
    ['quarter', '2026-01-01T00:00:00.000Z'],
    ['year', '2026-01-01T00:00:00.000Z'],
  ])('buckets UTC dates by %s', (unit, expected) => {
    const result = executeTransformPlan([rows[1]!], {
      dateBucket: { column: 'date', unit, as: 'period' },
    });
    expect(result[0]?.period).toBe(expected);
  });

  it('groups in first-seen order and supports sum, avg, min, max, and count', () => {
    const result = executeTransformPlan(rows, {
      groupBy: ['region'],
      aggregates: [
        { operation: 'sum', column: 'sales', as: 'sales_sum' },
        { operation: 'avg', column: 'sales', as: 'sales_avg' },
        { operation: 'min', column: 'units', as: 'units_min' },
        { operation: 'max', column: 'units', as: 'units_max' },
        { operation: 'count', as: 'row_count' },
      ],
    });
    expect(result).toEqual([
      { region: 'North', sales_sum: 40, sales_avg: 20, units_min: 2, units_max: 4, row_count: 2 },
      { region: 'South', sales_sum: 20, sales_avg: 20, units_min: 5, units_max: 5, row_count: 1 },
    ]);
  });

  it('makes a date bucket available to grouping', () => {
    const result = executeTransformPlan(rows, {
      dateBucket: { column: 'date', unit: 'month', as: 'month' },
      groupBy: ['month'],
      aggregates: [{ operation: 'sum', column: 'sales', as: 'sales' }],
    });
    expect(result).toEqual([
      { month: '2026-01-01T00:00:00.000Z', sales: 40 },
      { month: '2026-02-01T00:00:00.000Z', sales: 20 },
    ]);
  });

  it.each([
    ['2026-02-28', '2026-02-28T00:00:00.000Z'],
    ['2026-01-15T01:30:00+05:30', '2026-01-14T00:00:00.000Z'],
    [Date.UTC(2026, 0, 15, 12), '2026-01-15T00:00:00.000Z'],
  ])('buckets deterministic date input %s in UTC', (date, expected) => {
    expect(
      executeTransformPlan([{ date }], {
        dateBucket: { column: 'date', unit: 'day' },
      })[0]?.date,
    ).toBe(expected);
  });

  it.each(['2026-02-30', '01/02/2026', '2026-01-15T12:00:00'])(
    'rejects ambiguous or invalid date %s',
    (date) => {
      expect(() =>
        executeTransformPlan([{ date }], {
          dateBucket: { column: 'date', unit: 'day' },
        }),
      ).toThrow(/date/i);
    },
  );
});

describe('derived metrics, sorting, and limits', () => {
  it('computes percent of total and returns null for a zero total', () => {
    expect(
      executeTransformPlan(
        [
          { name: 'a', value: 1 },
          { name: 'b', value: 3 },
        ],
        { derived: [{ operation: 'percent_of_total', column: 'value', as: 'share' }] },
      ),
    ).toEqual([
      { name: 'a', value: 1, share: 25 },
      { name: 'b', value: 3, share: 75 },
    ]);
    expect(
      executeTransformPlan([{ value: 0 }, { value: 0 }], {
        derived: [{ operation: 'percent_of_total', column: 'value', as: 'share' }],
      }).map((row) => row.share),
    ).toEqual([null, null]);
  });

  it('computes finite percentages for very large finite values', () => {
    const result = executeTransformPlan([{ value: 1e307 }, { value: 1e307 }], {
      derived: [{ operation: 'percent_of_total', column: 'value', as: 'share' }],
    });
    expect(result.map((row) => row.share)).toEqual([50, 50]);
  });

  it('computes percent change and returns null for first, zero, or missing previous values', () => {
    const result = executeTransformPlan(
      [{ value: 10 }, { value: 20 }, { value: 0 }, { value: 5 }, { value: null }, { value: 10 }],
      { derived: [{ operation: 'percent_change', column: 'value', as: 'change' }] },
    );
    expect(result.map((row) => row.change)).toEqual([null, 100, -100, null, null, null]);
  });

  it('sorts stably and applies the limit last', () => {
    const input = [
      { id: 'first', value: 2 },
      { id: 'second', value: 1 },
      { id: 'third', value: 2 },
    ];
    expect(
      executeTransformPlan(input, { sort: [{ column: 'value', direction: 'desc' }], limit: 2 }).map(
        (row) => row.id,
      ),
    ).toEqual(['first', 'third']);
  });

  it('uses filters, buckets, groups, derived metrics, sort, then limit in that order', () => {
    const result = executeTransformPlan(rows, {
      filters: [{ column: 'sales', operator: 'gte', value: 10 }],
      dateBucket: { column: 'date', unit: 'month', as: 'month' },
      groupBy: ['month'],
      aggregates: [{ operation: 'sum', column: 'sales', as: 'total' }],
      derived: [{ operation: 'percent_of_total', column: 'total', as: 'share' }],
      sort: [{ column: 'total', direction: 'asc' }],
      limit: 1,
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ month: '2026-02-01T00:00:00.000Z', total: 20 });
    expect(result[0]?.share).toBeCloseTo(100 / 3);
  });
});

describe('transform validation and purity', () => {
  it.each(['__proto__', 'prototype', 'constructor'])(
    'rejects reserved transform alias %s',
    (alias) => {
      expect(() =>
        transformPlanSchema.parse({ aggregates: [{ operation: 'count', as: alias }] }),
      ).toThrow(/reserved/i);
    },
  );

  it('enforces 50 columns at input and after every output-producing stage', () => {
    const fiftyColumns = Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [`c${index}`, index]),
    );
    const fiftyOneColumns = { ...fiftyColumns, c50: 50 };
    expect(() => executeTransformPlan([fiftyOneColumns], {})).toThrow(/50 columns/i);
    expect(() =>
      executeTransformPlan([fiftyColumns], {
        dateBucket: { column: 'c0', unit: 'year', as: 'bucket' },
      }),
    ).toThrow(/50 columns/i);
    expect(() =>
      executeTransformPlan([fiftyColumns], {
        derived: [{ operation: 'percent_of_total', column: 'c0', as: 'share' }],
      }),
    ).toThrow(/50 columns/i);
    expect(() =>
      executeTransformPlan([fiftyColumns], {
        groupBy: Array.from({ length: 49 }, (_, index) => `c${index}`),
        aggregates: [
          { operation: 'count', as: 'count_one' },
          { operation: 'count', as: 'count_two' },
        ],
      }),
    ).toThrow(/50 columns/i);
  });

  it('counts an overwritten date bucket as one column', () => {
    const fiftyColumns = Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [`c${index}`, index]),
    );
    expect(
      executeTransformPlan([fiftyColumns], {
        dateBucket: { column: 'c0', unit: 'year' },
      }),
    ).toHaveLength(1);
  });
  it('preserves numeric metadata through an empty filter and returns the empty sum identity', () => {
    expect(
      executeTransformPlan([{ amount: 1 }], {
        filters: [{ column: 'amount', operator: 'gt', value: 10 }],
        aggregates: [{ operation: 'sum', column: 'amount', as: 'total' }],
      }),
    ).toEqual([{ total: 0 }]);
  });

  it('uses preserved metadata for later filters and date buckets after rows become empty', () => {
    expect(
      executeTransformPlan([{ date: '2026-01-15T00:00:00Z' }], {
        filters: [
          { column: 'date', operator: 'eq', value: 'not-present' },
          { column: 'date', operator: 'neq', value: 'also-not-present' },
        ],
        dateBucket: { column: 'date', unit: 'month' },
      }),
    ).toEqual([]);
  });

  it('updates empty-stage metadata when date bucketing changes a column to string', () => {
    expect(() =>
      executeTransformPlan([{ date: Date.UTC(2026, 0, 15) }], {
        filters: [{ column: 'date', operator: 'gt', value: Date.UTC(2027, 0, 1) }],
        dateBucket: { column: 'date', unit: 'month' },
        aggregates: [{ operation: 'sum', column: 'date', as: 'total' }],
      }),
    ).toThrow(/numeric/i);
  });

  it('preserves grouped aggregate metadata for derived metrics when no groups remain', () => {
    expect(
      executeTransformPlan([{ region: 'North', amount: 1 }], {
        filters: [{ column: 'amount', operator: 'gt', value: 10 }],
        groupBy: ['region'],
        aggregates: [{ operation: 'sum', column: 'amount', as: 'total' }],
        derived: [{ operation: 'percent_of_total', column: 'total', as: 'share' }],
      }),
    ).toEqual([]);
  });

  it('preserves genuine mixed-type rejection even after filtering to zero rows', () => {
    expect(() =>
      executeTransformPlan(
        [
          { kind: 'present', amount: 1 },
          { kind: 'present', amount: 'bad' },
        ],
        {
          filters: [{ column: 'kind', operator: 'eq', value: 'missing' }],
          aggregates: [{ operation: 'sum', column: 'amount', as: 'total' }],
        },
      ),
    ).toThrow(/numeric/i);
  });

  it('type-checks numeric aggregation after filters have run', () => {
    expect(
      executeTransformPlan(
        [
          { kind: 'keep', value: 10 },
          { kind: 'drop', value: 'not numeric' },
        ],
        {
          filters: [{ column: 'kind', operator: 'eq', value: 'keep' }],
          aggregates: [{ operation: 'sum', column: 'value', as: 'total' }],
        },
      ),
    ).toEqual([{ total: 10 }]);
  });

  it('rejects numeric aggregation after date bucketing changes the column type', () => {
    expect(() =>
      executeTransformPlan([{ date: Date.UTC(2026, 0, 15) }], {
        dateBucket: { column: 'date', unit: 'month' },
        aggregates: [{ operation: 'sum', column: 'date', as: 'total' }],
      }),
    ).toThrow(/numeric/i);
  });

  it.each([
    ['eq', '1'],
    ['neq', '1'],
    ['in', ['1']],
  ])(
    'rejects an incompatible %s operand instead of silently producing empty output',
    (operator, value) => {
      expect(() =>
        executeTransformPlan([{ amount: 1 }, { amount: 2 }], {
          filters: [{ column: 'amount', operator, value }],
        }),
      ).toThrow(/type/i);
    },
  );

  it('allows null equality operands only for columns that actually contain null', () => {
    expect(
      executeTransformPlan([{ amount: 1 }, { amount: null }], {
        filters: [{ column: 'amount', operator: 'eq', value: null }],
      }),
    ).toEqual([{ amount: null }]);
    expect(() =>
      executeTransformPlan([{ amount: 1 }], {
        filters: [{ column: 'amount', operator: 'eq', value: null }],
      }),
    ).toThrow(/type/i);
  });

  it('rejects unknown plan keys and bounds limits', () => {
    expect(() => transformPlanSchema.parse({ eval: 'return rows' })).toThrow();
    expect(() => transformPlanSchema.parse({ limit: 0 })).toThrow();
    expect(() => transformPlanSchema.parse({ limit: 2_001 })).toThrow();
  });

  it.each([
    [{ filters: [{ column: 'missing', operator: 'eq', value: 1 }] }, /missing/i],
    [{ groupBy: ['missing'] }, /missing/i],
    [{ aggregates: [{ operation: 'sum', column: 'label', as: 'total' }] }, /numeric/i],
    [{ aggregates: [{ operation: 'sum', column: 'missing', as: 'total' }] }, /missing/i],
    [{ derived: [{ operation: 'percent_of_total', column: 'label', as: 'share' }] }, /numeric/i],
    [{ sort: [{ column: 'missing', direction: 'asc' }] }, /missing/i],
    [{ dateBucket: { column: 'label', unit: 'month', as: 'month' } }, /date/i],
    [{ aggregates: [{ operation: 'count', as: 'not valid' }] }, /alias/i],
  ])('rejects invalid column/type/alias references %#', (plan, message) => {
    expect(() => executeTransformPlan(rows, plan)).toThrow(message);
    try {
      executeTransformPlan(rows, plan);
    } catch (error) {
      expect(error).toMatchObject({ code: 'INVALID_TRANSFORM' });
    }
  });

  it('never mutates input rows', () => {
    const input = structuredClone(rows);
    const before = structuredClone(input);
    const result = executeTransformPlan(input, {
      filters: [{ column: 'region', operator: 'eq', value: 'North' }],
      sort: [{ column: 'sales', direction: 'desc' }],
    });
    expect(input).toEqual(before);
    expect(result[0]).not.toBe(input[1]);
  });

  it('rejects transform arithmetic that would produce nonfinite scalar output', () => {
    expect(() =>
      executeTransformPlan([{ value: Number.MAX_VALUE }, { value: Number.MAX_VALUE }], {
        aggregates: [{ operation: 'sum', column: 'value', as: 'total' }],
      }),
    ).toThrow(/finite/i);
  });
});
