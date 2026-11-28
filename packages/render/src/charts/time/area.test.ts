import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['area'];
const svg = renderChart(fixture.spec).svg;

describe('area renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('fills the area from the zero baseline under the line', () => {
    expect(markAttributes(svg, 'area', 'fill')).toEqual([LIGHT_PALETTE.areaFill]);
    expect(markAttributes(svg, 'line', 'stroke')).toEqual([LIGHT_PALETTE.categorical[0]]);
    expect(markAttributes(svg, 'area', 'd')[0]?.endsWith('Z')).toBe(true);
  });
});
