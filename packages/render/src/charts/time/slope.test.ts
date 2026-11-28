import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['slope'];
const svg = renderChart(fixture.spec).svg;

describe('slope renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('connects the two values per label and colors rising lines positive', () => {
    expect(markTooltips(svg, 'line')[0]).toBe('Chile: 48 to 81');
    expect(new Set(markAttributes(svg, 'line', 'stroke'))).toEqual(
      new Set([LIGHT_PALETTE.positive]),
    );
    expect(svg).toContain('>Chile 48</text>');
  });
});
