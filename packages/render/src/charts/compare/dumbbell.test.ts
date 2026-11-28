import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['dumbbell'];
const svg = renderChart(fixture.spec).svg;

describe('dumbbell renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('joins the two values with a muted stem', () => {
    expect(markTooltips(svg, 'stem')[0]).toBe('Billing: 42 to 18');
    expect(new Set(markAttributes(svg, 'stem', 'stroke'))).toEqual(new Set([LIGHT_PALETTE.muted]));
    expect(markAttributes(svg, 'dot', 'fill').slice(0, 2)).toEqual(
      LIGHT_PALETTE.categorical.slice(0, 2),
    );
  });
});
