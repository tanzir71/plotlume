import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { describe, expect, it } from 'vitest';

import * as api from './index.js';

describe('@plotlume/render public entry', () => {
  it('exports the renderer, the exports and the adapters', () => {
    expect(Object.keys(api).sort()).toEqual([
      'RenderError',
      'recommendCharts',
      'renderChart',
      'supportedTypes',
      'toCanonicalJson',
      'toEmbedSnippet',
      'toHtmlDocument',
      'toMermaid',
      'upgradeSpecV1',
    ]);
  });

  it('renders through every export', () => {
    const spec = FIXTURES_V2.column.spec;
    expect(api.renderChart(spec).svg.startsWith('<svg ')).toBe(true);
    expect(api.toHtmlDocument(spec)).toContain('<figure><svg ');
    expect(api.toMermaid(spec)).toContain('xychart-beta');
    expect(api.toCanonicalJson(spec)).toContain('"type": "column"');
    expect(api.toEmbedSnippet(spec)).toContain('<plotlume-chart>');
    expect(api.recommendCharts(spec.data, 1)).toHaveLength(1);
  });
});
