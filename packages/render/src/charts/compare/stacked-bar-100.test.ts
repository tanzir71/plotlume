import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['stacked-bar-100'];
const svg = renderChart(fixture.spec).svg;

describe('stacked-bar-100 renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('shows shares of each row and percent ticks', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('Europe, Mobile: 58%');
    expect(svg).toContain('>58%</text>');
    expect(svg).toContain('>100%</text>');
  });
});
