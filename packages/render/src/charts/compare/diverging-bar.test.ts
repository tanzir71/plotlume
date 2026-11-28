import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['diverging-bar'];
const svg = renderChart(fixture.spec).svg;

describe('diverging-bar renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('colors gains and losses and prints signed values', () => {
    const fills = markAttributes(svg, 'bar', 'fill');
    expect(fills[0]).toBe(LIGHT_PALETTE.positive);
    expect(fills[2]).toBe(LIGHT_PALETTE.negative);
    expect(svg).toContain('>+42</text>');
    expect(svg).toContain('>-12</text>');
  });
});
