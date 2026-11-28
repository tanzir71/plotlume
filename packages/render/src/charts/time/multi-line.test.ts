import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['multi-line'];
const svg = renderChart(fixture.spec).svg;

describe('multi-line renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('labels each line at its end instead of a legend', () => {
    expect(markAttributes(svg, 'line', 'stroke')).toEqual(LIGHT_PALETTE.categorical.slice(0, 3));
    expect(markTooltips(svg, 'line')).toEqual(['Web', 'App', 'Retail']);
    expect(svg).toContain('>Retail</text>');
  });
});
