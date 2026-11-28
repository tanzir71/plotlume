import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['calendar-heatmap'];
const svg = renderChart(fixture.spec).svg;

describe('calendar-heatmap renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws one cell per day from the first to the last date', () => {
    const tooltips = markTooltips(svg, 'cell');
    expect(tooltips[0]).toBe('2025-01-06: 0');
    expect(tooltips[83]).toBe('2025-03-30: 5');
  });
});
