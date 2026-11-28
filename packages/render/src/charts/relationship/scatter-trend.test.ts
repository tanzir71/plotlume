import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['scatter-trend'];
const svg = renderChart(fixture.spec).svg;

describe('scatter-trend renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('adds one dashed least-squares trend line', () => {
    expect(markTooltips(svg, 'trend')[0]?.startsWith('Trend: slope 4.')).toBe(true);
    expect(markAttributes(svg, 'trend', 'stroke-dasharray')).toEqual(['6 4']);
  });
});
