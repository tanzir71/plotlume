import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['tile-grid-map'];
const svg = renderChart(fixture.spec).svg;

describe('tile-grid-map renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws every state and fills data on the ramp', () => {
    const tooltips = markTooltips(svg, 'tile');
    const fills = markAttributes(svg, 'tile', 'fill');
    expect(fills[tooltips.indexOf('Colorado: 24')]).toBe(LIGHT_PALETTE.sequential[4]);
    expect(fills[tooltips.indexOf('Mississippi: 6')]).toBe(LIGHT_PALETTE.sequential[0]);
    expect(fills[tooltips.indexOf('Alaska: no data')]).toBe(LIGHT_PALETTE.muted);
  });
});
