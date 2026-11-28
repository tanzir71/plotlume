import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['kpi-sparkline'];
const svg = renderChart(fixture.spec).svg;

describe('kpi-sparkline renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('shows the last value, its change and the trend', () => {
    expect(svg).toContain('>11,600</text>');
    expect(svg).toContain('>+6.4% vs previous</text>');
    expect(markTooltips(svg, 'line')).toEqual(['Weekly active users']);
  });
});
