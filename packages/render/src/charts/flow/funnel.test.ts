import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['funnel'];
const svg = renderChart(fixture.spec).svg;

describe('funnel renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('narrows bars by value and prints the share of the first stage', () => {
    const widths = markAttributes(svg, 'bar', 'width').map(Number);
    expect([...widths].sort((a, b) => b - a)).toEqual(widths);
    expect(svg).toContain('>10,000 · 100%</text>');
  });
});
