import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['step-line'];
const svg = renderChart(fixture.spec).svg;

describe('step-line renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws horizontal then vertical steps', () => {
    const [d] = markAttributes(svg, 'line', 'd');
    expect(d?.match(/H/g)).toHaveLength(fixture.spec.data.length - 1);
    expect(d?.match(/V/g)).toHaveLength(fixture.spec.data.length - 1);
  });
});
