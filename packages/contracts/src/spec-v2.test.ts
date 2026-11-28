import { describe, expect, it } from 'vitest';

import { CHART_CATALOG, CHART_FAMILIES, CHART_TYPES_V2 } from './chart-catalog.js';
import { FIXTURE_LIST_V2, FIXTURES_V2 } from './fixtures-v2.js';
import { chartSpecV2Schema } from './spec-v2.js';

describe('chart catalog', () => {
  it('lists 46 types across the 8 families', () => {
    expect(CHART_TYPES_V2).toHaveLength(46);
    expect(new Set(CHART_TYPES_V2.map((type) => CHART_CATALOG[type].family))).toEqual(
      new Set(CHART_FAMILIES),
    );
  });

  it('has one fixture per type, in catalog order', () => {
    expect(FIXTURE_LIST_V2.map((fixture) => fixture.type)).toEqual(CHART_TYPES_V2);
  });
});

describe('chartSpecV2Schema', () => {
  it.each(CHART_TYPES_V2)('accepts the %s fixture', (type) => {
    const result = chartSpecV2Schema.safeParse(FIXTURES_V2[type].spec);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it('rejects a missing required channel', () => {
    const spec = { ...FIXTURES_V2.column.spec, encoding: { category: 'channel' } };
    const messages = chartSpecV2Schema.safeParse(spec).error?.issues.map((issue) => issue.message);
    expect(messages).toContain('column requires encoding.value');
  });

  it('rejects an unknown column', () => {
    const spec = { ...FIXTURES_V2.column.spec, encoding: { category: 'channel', value: 'nope' } };
    const messages = chartSpecV2Schema.safeParse(spec).error?.issues.map((issue) => issue.message);
    expect(messages).toContain('Unknown data key: nope');
  });

  it('rejects text in a numeric channel', () => {
    const spec = {
      ...FIXTURES_V2.column.spec,
      encoding: { category: 'channel', value: 'channel' },
    };
    const messages = chartSpecV2Schema.safeParse(spec).error?.issues.map((issue) => issue.message);
    expect(messages).toContain('encoding.value must reference numeric data');
  });

  it('rejects the wrong number of series', () => {
    const spec = {
      ...FIXTURES_V2.slope.spec,
      encoding: { label: 'country', series: [{ key: 'y2015', label: '2015' }] },
    };
    const messages = chartSpecV2Schema.safeParse(spec).error?.issues.map((issue) => issue.message);
    expect(messages).toContain('slope needs 2 to 2 series');
  });

  it('rejects version 1 and unknown types', () => {
    expect(chartSpecV2Schema.safeParse({ ...FIXTURES_V2.line.spec, version: '1' }).success).toBe(
      false,
    );
    expect(chartSpecV2Schema.safeParse({ ...FIXTURES_V2.line.spec, type: 'radar' }).success).toBe(
      false,
    );
  });
});
