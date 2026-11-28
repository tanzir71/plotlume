import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['choropleth'];
const svg = renderChart(fixture.spec).svg;

describe('choropleth renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('fills matched states on the sequential ramp and the rest muted', () => {
    const tooltips = markTooltips(svg, 'region');
    const fills = markAttributes(svg, 'region', 'fill');
    const california = tooltips.indexOf('California: 5.3');
    expect(fills[california]).toBe(LIGHT_PALETTE.sequential[4]);
    expect(fills[tooltips.indexOf('North Dakota: 2.1')]).toBe(LIGHT_PALETTE.sequential[0]);
    expect(fills[tooltips.indexOf('Oregon: no data')]).toBe(LIGHT_PALETTE.muted);
  });
});
