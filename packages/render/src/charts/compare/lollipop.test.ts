import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['lollipop'];
const svg = renderChart(fixture.spec).svg;

describe('lollipop renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('starts every stem at zero and ends it at the dot', () => {
    expect(new Set(markAttributes(svg, 'stem', 'x1')).size).toBe(1);
    expect(markAttributes(svg, 'stem', 'x2')).toEqual(markAttributes(svg, 'dot', 'cx'));
    expect(markTooltips(svg, 'dot')[0]).toBe('Search: 54');
  });
});
