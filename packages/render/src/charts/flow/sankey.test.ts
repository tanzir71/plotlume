import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['sankey'];
const svg = renderChart(fixture.spec).svg;

describe('sankey renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws a ribbon per link and a node per name', () => {
    expect(markTooltips(svg, 'link')[0]).toBe('Visitors → Signup: 60');
    expect(markTooltips(svg, 'node')[0]).toBe('Visitors: 100');
    expect(svg).toContain('>Paid 20</text>');
  });
});
