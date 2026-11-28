import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['hex-map'];
const svg = renderChart(fixture.spec).svg;

describe('hex-map renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws every state as a hexagon', () => {
    const tooltips = markTooltips(svg, 'tile');
    expect(markAttributes(svg, 'tile', 'points')[0]?.split(' ')).toHaveLength(6);
    expect(markAttributes(svg, 'tile', 'fill')[tooltips.indexOf('North Dakota: 61')]).toBe(
      LIGHT_PALETTE.sequential[4],
    );
  });
});
