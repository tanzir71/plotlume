import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['pie'];
const svg = renderChart(fixture.spec).svg;

describe('pie renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('labels slices with their share and colors them in series order', () => {
    expect(markTooltips(svg, 'slice')).toEqual([
      'Mobile: 61%',
      'Desktop: 31%',
      'Tablet: 6%',
      'Other: 2%',
    ]);
    expect(markAttributes(svg, 'slice', 'fill')).toEqual(LIGHT_PALETTE.categorical.slice(0, 4));
  });
});
