import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['connected-scatter'];
const svg = renderChart(fixture.spec).svg;

describe('connected-scatter renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('joins the points in data order and labels both ends', () => {
    expect(markTooltips(svg, 'dot')[0]).toBe('2018: 3.9, 2.4');
    expect(svg).toContain('>2018</text>');
    expect(svg).toContain('>2025</text>');
  });
});
