import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['table'];
const svg = renderChart(fixture.spec).svg;

describe('table renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('renders a header and one row group per data row', () => {
    expect(svg).toContain('>account</text>');
    expect(markTooltips(svg, 'row')[0]).toBe(
      'account: Northwind, region: EMEA, seats: 420, value: 182000',
    );
    expect(svg).toContain('>182,000</text>');
  });
});
