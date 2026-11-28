import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['bubble'];
const svg = renderChart(fixture.spec).svg;

describe('bubble renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws the largest bubble first so small ones stay visible', () => {
    const tooltips = markTooltips(svg, 'dot');
    expect(tooltips[0]?.startsWith('US:')).toBe(true);
    const radii = markAttributes(svg, 'dot', 'r').map(Number);
    expect(radii[0]).toBeGreaterThan(radii[radii.length - 1]!);
  });
});
