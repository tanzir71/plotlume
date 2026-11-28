import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { EMBED_ELEMENT_NAME } from '@plotlume/contracts/render-api';
import { countMarks } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { definePlotlumeChart } from './index.js';

describe('@plotlume/embed entry', () => {
  it('registers <plotlume-chart> with the real renderer on import', () => {
    expect(customElements.get(EMBED_ELEMENT_NAME)).toBeDefined();
    expect(typeof definePlotlumeChart).toBe('function');
  });

  it('renders a fixture end to end inside the shadow root', () => {
    const element = document.createElement(EMBED_ELEMENT_NAME);
    element.setAttribute('spec', JSON.stringify(FIXTURES_V2.pie.spec));
    document.body.append(element);
    const svg = element.shadowRoot?.innerHTML ?? '';
    expect(countMarks(svg)).toEqual({ slice: 4 });
    expect(svg).toContain('<title id="pl1-title">Traffic by device</title>');
    element.remove();
  });
});
