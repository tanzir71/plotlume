import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['heatmap'];
const svg = renderChart(fixture.spec).svg;

describe('heatmap renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('fills cells on the sequential ramp', () => {
    const fills = new Set(markAttributes(svg, 'cell', 'fill'));
    expect(fills.has(LIGHT_PALETTE.sequential[0]!)).toBe(true);
    expect(fills.has(LIGHT_PALETTE.sequential[4]!)).toBe(true);
    expect(markTooltips(svg, 'cell')[0]).toBe('Mon, 9am: 20');
  });
});
