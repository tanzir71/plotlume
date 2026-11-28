import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

import { recommendCharts } from './recommend.js';

const types = (rows: Parameters<typeof recommendCharts>[0], limit?: number) =>
  recommendCharts(rows, limit).map((item) => item.type);

describe('recommendCharts', () => {
  it('suggests time charts first for dates with numbers', () => {
    expect(types(FIXTURES_V2['multi-line'].spec.data)).toEqual([
      'multi-line',
      'stacked-area',
      'line',
      'area',
      'table',
    ]);
  });

  it('suggests categorical charts for text with one number', () => {
    expect(types(FIXTURES_V2.column.spec.data)).toEqual(['column', 'donut', 'treemap', 'table']);
    expect(types(FIXTURES_V2['diverging-bar'].spec.data, 3)).toEqual([
      'diverging-bar',
      'bar',
      'column',
    ]);
  });

  it('suggests maps for US states and scatter for numbers only', () => {
    expect(types(FIXTURES_V2.choropleth.spec.data, 2)).toEqual(['choropleth', 'tile-grid-map']);
    expect(types(FIXTURES_V2.bubble.spec.data, 1)).toEqual(['grouped-column']);
    expect(
      types(
        [
          { a: 1, b: 2, c: 3 },
          { a: 2, b: 3, c: 1 },
        ],
        2,
      ),
    ).toEqual(['bubble', 'scatter']);
  });

  it('only returns suggestions that form valid specs, with a reason', () => {
    for (const fixture of Object.values(FIXTURES_V2)) {
      for (const item of recommendCharts(fixture.spec.data, 10)) {
        const spec = {
          version: '2',
          type: item.type,
          title: 'T',
          description: 'D',
          data: fixture.spec.data,
          encoding: item.encoding,
        };
        expect(chartSpecV2Schema.safeParse(spec).success).toBe(true);
        expect(item.reason.length).toBeGreaterThan(0);
      }
    }
  });
});
