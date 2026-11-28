import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['line'];
const svg = renderChart(fixture.spec).svg;

describe('line renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws one straight segment per row after the first', () => {
    const [d] = markAttributes(svg, 'line', 'd');
    expect(d?.startsWith('M')).toBe(true);
    expect(d?.match(/L/g)).toHaveLength(fixture.spec.data.length - 1);
    expect(markAttributes(svg, 'line', 'stroke')).toEqual([LIGHT_PALETTE.categorical[0]]);
    expect(markTooltips(svg, 'line')).toEqual(['Revenue']);
  });

  it('draws the annotation label', () => {
    expect(svg).toContain('>Price change</text>');
  });
});
