import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['grouped-column'];
const svg = renderChart(fixture.spec).svg;

describe('grouped-column renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('places series side by side inside each category', () => {
    expect(markTooltips(svg, 'bar').slice(0, 2)).toEqual(['Q1, 2024: 12', 'Q1, 2025: 14']);
    const xs = markAttributes(svg, 'bar', 'x').map(Number);
    expect(xs[1]).toBeGreaterThan(xs[0]!);
    expect(markAttributes(svg, 'bar', 'fill').slice(0, 2)).toEqual(
      LIGHT_PALETTE.categorical.slice(0, 2),
    );
  });
});
