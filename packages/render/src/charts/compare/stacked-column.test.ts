import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['stacked-column'];
const svg = renderChart(fixture.spec).svg;

describe('stacked-column renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('stacks segments upward in series order', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('Q1, Low: 120');
    const ys = markAttributes(svg, 'bar', 'y').map(Number);
    expect(ys[1]).toBeLessThan(ys[0]!);
  });
});
