import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['bullet'];
const svg = renderChart(fixture.spec).svg;

describe('bullet renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws value bars and goal lines per row', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('Revenue: 82');
    expect(markTooltips(svg, 'target')[0]).toBe('Revenue goal: 100');
    expect(svg).toContain('>82 of 100</text>');
  });
});
