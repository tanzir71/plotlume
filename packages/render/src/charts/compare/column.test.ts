import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['column'];
const svg = renderChart(fixture.spec).svg;

describe('column renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws bars in data order with value labels', () => {
    expect(markTooltips(svg, 'bar')).toEqual([
      'Search: 48',
      'Direct: 31',
      'Social: 22',
      'Email: 14',
      'Referral: 9',
    ]);
    const heights = markAttributes(svg, 'bar', 'height').map(Number);
    expect(heights[0]).toBeGreaterThan(heights[1]!);
    expect(svg).toContain('>48</text>');
  });
});
