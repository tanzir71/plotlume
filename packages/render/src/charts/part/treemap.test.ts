import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['treemap'];
const svg = renderChart(fixture.spec).svg;

describe('treemap renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('gives the largest value the largest cell', () => {
    const areas = markAttributes(svg, 'cell', 'width').map(
      (w, i) => Number(w) * Number(markAttributes(svg, 'cell', 'height')[i]),
    );
    expect(Math.max(...areas)).toBe(areas[0]);
    expect(svg).toContain('>Video</text>');
  });
});
