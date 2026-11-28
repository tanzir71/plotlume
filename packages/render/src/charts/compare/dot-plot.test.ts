import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['dot-plot'];
const svg = renderChart(fixture.spec).svg;

describe('dot-plot renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws one dot per series on each row', () => {
    expect(markTooltips(svg, 'dot').slice(0, 2)).toEqual([
      'Austin, Car: 26',
      'Austin, Transit: 44',
    ]);
    expect(markAttributes(svg, 'dot', 'fill').slice(0, 2)).toEqual(
      LIGHT_PALETTE.categorical.slice(0, 2),
    );
  });
});
