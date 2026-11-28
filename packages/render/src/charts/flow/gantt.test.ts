import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['gantt'];
const svg = renderChart(fixture.spec).svg;

describe('gantt renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('places each task between its dates', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('Research: 2025-03-03 to 2025-03-14');
    const xs = markAttributes(svg, 'bar', 'x').map(Number);
    expect(xs[1]).toBeGreaterThan(xs[0]!);
  });
});
