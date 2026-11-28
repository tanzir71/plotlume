import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { DARK_PALETTE, LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkWellFormed } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import {
  arcPath,
  bandScale,
  beeswarm,
  bins,
  boxStats,
  categoryColor,
  createContext,
  createFormatter,
  finishChart,
  fitGeography,
  getGeography,
  kde,
  layoutPlot,
  linearRegression,
  linearScale,
  linePath,
  mark,
  matchRegion,
  matchTile,
  num,
  parseDate,
  pointScale,
  sankeyLayout,
  sequentialColor,
  squarify,
  stack,
  textOn,
  timeScale,
  truncate,
  US_TILES,
  xyFrame,
} from './index.js';

describe('svg', () => {
  it('rounds numbers and refuses non-finite values', () => {
    expect(num(1.23456)).toBe('1.23');
    expect(num(-0.001)).toBe('0');
    expect(() => num(Number.NaN)).toThrow(RangeError);
  });

  it('writes marks with data-pl-mark and an escaped tooltip', () => {
    expect(mark('bar', 'rect', { x: 1, y: 2.345, fill: '#134e5a' }, 'A & B')).toBe(
      '<rect data-pl-mark="bar" x="1" y="2.35" fill="#134e5a"><title>A &amp; B</title></rect>',
    );
    expect(
      linePath([
        [0, 0],
        [10, 5],
      ]),
    ).toBe('M0 0L10 5');
  });

  it('draws arcs and full rings', () => {
    expect(arcPath(50, 50, 0, 40, 0, Math.PI / 2)).toBe('M50 10A40 40 0 0 1 90 50L50 50Z');
    expect(arcPath(50, 50, 20, 40, 0, Math.PI * 2)).toContain('A20 20 0 1 0');
  });
});

describe('scales', () => {
  it('builds nice linear ticks including zero', () => {
    const scale = linearScale([12, 87], [300, 0], { zero: true });
    expect(scale.domain).toEqual([0, 100]);
    expect(scale.ticks).toEqual([0, 20, 40, 60, 80, 100]);
    expect(scale.map(50)).toBe(150);
  });

  it('lays out bands and points', () => {
    const band = bandScale(['a', 'b', 'c'], [0, 310], 0.24);
    expect(band.start('a')).toBeCloseTo(22.96, 1);
    expect(band.bandwidth).toBeCloseTo(72.72, 1);
    const point = pointScale(['a', 'b', 'c'], [0, 100]);
    expect([point.map('a'), point.map('b'), point.map('c')]).toEqual([0, 50, 100]);
  });

  it('picks monthly ticks for eight months', () => {
    const values = ['2025-01', '2025-08'].map((month) => parseDate(month)!);
    const scale = timeScale(values, [0, 500]);
    expect(scale.unit).toBe('month');
    expect(scale.ticks.length).toBeGreaterThanOrEqual(4);
    expect(createFormatter().date(scale.ticks[0]!, scale.unit)).toBe('Jan 25');
  });
});

describe('format', () => {
  it('formats values, compact ticks, percents and quarters', () => {
    const fmt = createFormatter();
    expect(fmt.value(1234.567)).toBe('1,234.57');
    expect(fmt.tick(1_284_000)).toBe('1.3M');
    expect(fmt.percent(0.425)).toBe('42.5%');
    expect(fmt.date(Date.UTC(2025, 3, 1), 'quarter')).toBe('Q2 2025');
    const currency = createFormatter({
      value: { style: 'currency', currency: 'USD', notation: 'compact' },
    });
    expect(currency.value(1_284_000)).toBe('$1.28M');
  });
});

describe('colors', () => {
  it('mutes non-highlighted categories and steps the sequential ramp', () => {
    const spec = FIXTURES_V2.bar.spec;
    expect(categoryColor(spec, LIGHT_PALETTE, 'Canada', 2)).toBe(LIGHT_PALETTE.focus);
    expect(categoryColor(spec, LIGHT_PALETTE, 'Japan', 1)).toBe(LIGHT_PALETTE.muted);
    expect(sequentialColor(LIGHT_PALETTE, 10, [0, 10])).toBe(LIGHT_PALETTE.sequential[4]);
    expect(sequentialColor(LIGHT_PALETTE, 0, [0, 10])).toBe(LIGHT_PALETTE.sequential[0]);
    expect(textOn(LIGHT_PALETTE, '#134e5a')).toBe(LIGHT_PALETTE.background);
    expect(textOn(DARK_PALETTE, '#7ccbd0')).toBe(DARK_PALETTE.background);
  });
});

describe('layout', () => {
  it('bins, box stats, density and regression', () => {
    expect(bins([0, 1, 2, 3, 4], 2).map((bin) => bin.count)).toEqual([2, 3]);
    expect(boxStats([1, 2, 3, 4, 5])).toEqual({ min: 1, q1: 2, median: 3, q3: 4, max: 5 });
    expect(kde([1, 2, 3], 10)).toHaveLength(10);
    expect(
      linearRegression([
        [0, 1],
        [1, 3],
        [2, 5],
      ]),
    ).toEqual({ slope: 2, intercept: 1 });
  });

  it('stacks positive and negative values, and normalizes', () => {
    const rows = [{ a: 2, b: 3, c: -1 }];
    expect(stack(rows, ['a', 'b', 'c'])[0]!.map((s) => [s.y0, s.y1])).toEqual([
      [0, 2],
      [2, 5],
      [-1, 0],
    ]);
    expect(stack(rows, ['a', 'b'], true)[0]!.map((s) => s.y1)).toEqual([0.4, 1]);
  });

  it('squarifies into the rect without losing area', () => {
    const rects = squarify([6, 6, 4, 3, 2, 2, 1], { x: 0, y: 0, width: 600, height: 400 });
    const area = rects.reduce((a, r) => a + r.width * r.height, 0);
    expect(area).toBeCloseTo(240_000, 0);
    for (const r of rects) {
      expect(r.x + r.width).toBeLessThanOrEqual(600.001);
      expect(r.y + r.height).toBeLessThanOrEqual(400.001);
    }
  });

  it('spreads beeswarm dots apart and lays out sankey columns', () => {
    const points = beeswarm([10, 10, 10], 4, 50);
    expect(new Set(points.map(([, y]) => y)).size).toBe(3);
    const layout = sankeyLayout(
      [
        { source: 'A', target: 'B', value: 6 },
        { source: 'A', target: 'C', value: 4 },
        { source: 'B', target: 'D', value: 6 },
      ],
      { x: 0, y: 0, width: 300, height: 200 },
    );
    expect(layout.nodes.map((node) => [node.name, node.column])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 1],
      ['D', 2],
    ]);
    expect(layout.links).toHaveLength(3);
  });
});

describe('geo', () => {
  it('matches regions by code, name and FIPS', () => {
    const us = getGeography('us-states');
    expect(us.shapes).toHaveLength(51);
    expect(matchRegion(us, 'ca')?.id).toBe('CA');
    expect(matchRegion(us, 'California')?.id).toBe('CA');
    expect(matchRegion(us, 6)?.id).toBe('CA');
    expect(matchRegion(getGeography('world'), 'FRA')?.name).toBe('France');
    expect(matchRegion(getGeography('world'), 'United States')?.id).toBe('USA');
    expect(US_TILES).toHaveLength(51);
    expect(matchTile('Texas')).toEqual({ postal: 'TX', name: 'Texas', col: 3, row: 7 });
  });

  it('fits a geography into a rect', () => {
    const fit = fitGeography(getGeography('us-states'), { x: 0, y: 0, width: 487.5, height: 400 });
    expect(fit.scale).toBe(0.5);
    expect(fit.transform).toBe('translate(0 47.5) scale(0.5)');
  });
});

describe('context and frame', () => {
  it('lays out chrome, legend and a cartesian frame into well-formed svg', () => {
    const spec = FIXTURES_V2['multi-line'].spec;
    const ctx = createContext(spec, { theme: 'dark' });
    const layout = layoutPlot(ctx, [
      { label: 'Web', color: ctx.palette.categorical[0]!, shape: 'line' },
      { label: 'App', color: ctx.palette.categorical[1]!, shape: 'line' },
    ]);
    expect(layout.plot.y).toBeGreaterThan(ctx.body.y);
    const frame = xyFrame(
      ctx,
      layout.plot,
      { kind: 'auto', values: spec.data.map((row) => row['month'] ?? null) },
      { kind: 'linear', values: [50, 171] },
    );
    expect(frame.x.kind).toBe('time');
    expect(frame.xPos('2025-01')).toBeCloseTo(frame.plot.x, 5);
    const svg = finishChart(ctx, [layout.legend, frame.grid, frame.axes, frame.overlays]);
    expect(checkWellFormed(svg)).toEqual([]);
    expect(svg).toContain(`fill="${DARK_PALETTE.background}"`);
  });

  it('truncates long text and validates options', () => {
    expect(truncate('A very long category label', 60, 12).endsWith('…')).toBe(true);
    expect(() => createContext(FIXTURES_V2.line.spec, { width: 50 })).toThrow(
      'width must be an integer',
    );
  });
});
