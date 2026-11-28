import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['bump'];
const svg = renderChart(fixture.spec).svg;

describe('bump renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('puts rank 1 at the top and draws a dot per season', () => {
    const tooltips = markTooltips(svg, 'dot');
    expect(tooltips[0]).toBe('Lions: #1');
    const ys = markAttributes(svg, 'dot', 'cy').map(Number);
    expect(ys[0]).toBeLessThan(ys[1]!);
  });
});
