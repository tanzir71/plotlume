import { CHART_TYPES_V2 } from '@plotlume/contracts/chart-catalog';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ChartTypes } from './ChartTypes';

describe('ChartTypes', () => {
  it('links every chart type to its page, grouped in eight families', () => {
    const { container } = renderPage(<ChartTypes />);
    expect(container.querySelectorAll('.lp-family')).toHaveLength(8);
    for (const type of CHART_TYPES_V2) {
      expect(container.querySelector(`.lp-family a[href="/charts/${type}"]`)).toBeTruthy();
    }
    expect(container.querySelectorAll('.lp-family .pl-thumb')).toHaveLength(CHART_TYPES_V2.length);
  });

  it('recommends a tile grid map with three alternatives', () => {
    const { container } = renderPage(<ChartTypes />);
    expect(screen.getByRole('heading', { name: 'Why a tile grid map' })).toBeTruthy();
    const alternatives = [...container.querySelectorAll('.lp-recommend-alternatives a')].map((a) =>
      a.getAttribute('href'),
    );
    expect(alternatives).toEqual(['/charts/choropleth', '/charts/bar', '/charts/symbol-map']);
    expect(container.querySelectorAll('.lp-recommend-legend li')).toHaveLength(5);
  });
});
