import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['sunburst'];
const svg = renderChart(fixture.spec).svg;

describe('sunburst renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws the group ring first, then the leaves', () => {
    expect(markTooltips(svg, 'arc').slice(0, 3)).toEqual([
      'Hardware: 84',
      'Software: 52',
      'Services: 34',
    ]);
    expect(markTooltips(svg, 'arc')[3]).toBe('Hardware / Laptops: 40');
  });
});
