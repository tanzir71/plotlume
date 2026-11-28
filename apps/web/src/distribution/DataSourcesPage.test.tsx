import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LIBRARY_CHARTS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { DataSourcesPage, dataSources } from './DataSourcesPage';

describe('DataSourcesPage', () => {
  it('lists one row per chart origin', () => {
    const { container } = renderPage(<DataSourcesPage />, '/app/data');
    const sources = dataSources();
    expect(container.querySelectorAll('.ds-list li')).toHaveLength(sources.length);
    expect(sources.reduce((sum, source) => sum + source.charts.length, 0)).toBe(
      LIBRARY_CHARTS.length,
    );
    expect(sources.find((source) => source.path === 'POST /v1/charts')?.kind).toBe('API');
    expect(screen.getByRole('link', { name: /Upload data/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
  });
});
