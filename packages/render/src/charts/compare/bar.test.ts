import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['bar'];
const svg = renderChart(fixture.spec).svg;

describe('bar renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('sorts descending and mutes everything but the highlight', () => {
    expect(markTooltips(svg, 'bar').slice(0, 3)).toEqual(['Norway: 82', 'Japan: 78', 'Canada: 76']);
    const fills = markAttributes(svg, 'bar', 'fill');
    expect(fills[2]).toBe(LIGHT_PALETTE.focus);
    expect(fills[0]).toBe(LIGHT_PALETTE.muted);
  });
});
