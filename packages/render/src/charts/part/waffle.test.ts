import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['waffle'];
const svg = renderChart(fixture.spec).svg;

describe('waffle renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('splits 100 cells by share', () => {
    const fills = markAttributes(svg, 'cell', 'fill');
    expect(fills.filter((fill) => fill === LIGHT_PALETTE.categorical[0])).toHaveLength(64);
    expect(fills.filter((fill) => fill === LIGHT_PALETTE.categorical[1])).toHaveLength(21);
    expect(fills.filter((fill) => fill === LIGHT_PALETTE.categorical[2])).toHaveLength(15);
    expect(svg).toContain('>Car 64%</text>');
  });
});
