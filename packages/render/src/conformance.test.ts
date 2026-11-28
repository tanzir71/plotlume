import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { checkChart } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart, supportedTypes } from './index.js';

/** Planner-owned safety net: every registered renderer must pass conformance in every mode. */
describe('every registered renderer', () => {
  it.each(supportedTypes())('%s conforms in light, dark and plot-only modes', (type) => {
    const fixture = FIXTURES_V2[type];
    const light = renderChart(fixture.spec);
    expect(light.type).toBe(type);
    expect(checkChart(fixture, light.svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 });
    expect(checkChart(fixture, dark.svg, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
    const plot = renderChart(fixture.spec, { chrome: 'plot', idPrefix: 'p2' });
    expect(checkChart(fixture, plot.svg)).toEqual([]);
    expect(renderChart(fixture.spec).svg).toBe(light.svg);
  });
});

describe('renderChart errors', () => {
  it('rejects invalid specs and options with RenderError codes', () => {
    expect(() => renderChart({ version: '2', type: 'line' })).toThrow(RenderError);
    try {
      renderChart({ ...FIXTURES_V2.line.spec, title: '' });
    } catch (error) {
      expect((error as RenderError).code).toBe('invalid_spec');
      expect((error as RenderError).issues[0]).toContain('title');
    }
    try {
      renderChart(FIXTURES_V2.line.spec, { width: 10 });
    } catch (error) {
      expect((error as RenderError).code).toBe('invalid_options');
    }
  });
});
