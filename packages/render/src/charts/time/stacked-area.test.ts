import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['stacked-area'];
const svg = renderChart(fixture.spec).svg;

describe('stacked-area renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('stacks one area per series in series colors', () => {
    expect(markAttributes(svg, 'area', 'fill')).toEqual(LIGHT_PALETTE.categorical.slice(0, 3));
    expect(markTooltips(svg, 'area')).toEqual(['Solar', 'Wind', 'Gas']);
  });
});
