import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { resolveRuntimeConfig } from '../config/runtime';
import { LIBRARY_CHARTS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { filterCharts, LibraryPage } from './LibraryPage';

const fixture = resolveRuntimeConfig({
  VITE_PREVIEW_MODE: 'fixture',
  VITE_API_BASE_URL: undefined,
  VITE_BILLING_ENABLED: undefined,
});

describe('LibraryPage', () => {
  it('lists every fixture chart with source, access and findings', () => {
    const { container } = renderPage(<LibraryPage config={fixture} />, '/app/charts');
    expect(screen.getByRole('heading', { level: 1, name: 'Charts' })).toBeTruthy();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(LIBRARY_CHARTS.length);
    expect(screen.getByRole('link', { name: /New chart/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('note').textContent).toContain('has a finding that failed its check');
    expect(screen.getByRole('link', { name: 'Review' }).getAttribute('href')).toBe(
      '/app/studio?state=flagged',
    );
  });

  it('filters by source and search', () => {
    const { container } = renderPage(<LibraryPage config={fixture} />, '/app/charts');
    fireEvent.click(screen.getByRole('button', { name: 'Action' }));
    expect(container.querySelectorAll('tbody tr')).toHaveLength(
      filterCharts(LIBRARY_CHARTS, 'Action', '').length,
    );
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Search charts and data' }), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText(/No charts match/)).toBeTruthy();
  });

  it('matches titles and origins case-insensitively', () => {
    expect(filterCharts(LIBRARY_CHARTS, 'all', 'LATENCY').map((chart) => chart.id)).toEqual([
      'p95r',
    ]);
    expect(
      filterCharts(LIBRARY_CHARTS, 'Studio', '').every((chart) => chart.source === 'Studio'),
    ).toBe(true);
  });
});
