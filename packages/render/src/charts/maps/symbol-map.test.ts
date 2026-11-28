import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['symbol-map'];
const svg = renderChart(fixture.spec).svg;

describe('symbol-map renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('sizes circles by value, largest first', () => {
    expect(markTooltips(svg, 'symbol')[0]).toBe('California: 3.9');
    const radii = markAttributes(svg, 'symbol', 'r').map(Number);
    expect(radii[0]).toBeGreaterThan(radii[9]!);
  });
});
