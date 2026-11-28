import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['column-line'];
const svg = renderChart(fixture.spec).svg;

describe('column-line renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws columns for the first series and a line on a right axis for the second', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('2025-01: 320');
    expect(markTooltips(svg, 'line')).toEqual(['Conversion %']);
    expect(svg).toContain('>3.5</text>');
  });
});
