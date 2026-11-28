import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['waterfall'];
const svg = renderChart(fixture.spec).svg;

describe('waterfall renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('colors increases and decreases and prints signed values', () => {
    expect(markAttributes(svg, 'bar', 'fill')).toEqual([
      LIGHT_PALETTE.positive,
      LIGHT_PALETTE.positive,
      LIGHT_PALETTE.negative,
      LIGHT_PALETTE.negative,
      LIGHT_PALETTE.negative,
      LIGHT_PALETTE.positive,
    ]);
    expect(svg).toContain('>+120</text>');
    expect(svg).toContain('>-12</text>');
  });
});
