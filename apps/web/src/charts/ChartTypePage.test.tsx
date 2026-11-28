import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ChartTypePage, isChartType } from './ChartTypePage';

function renderType(path: string) {
  return renderPage(
    <Routes>
      <Route path="/charts/:type" element={<ChartTypePage />} />
    </Routes>,
    path,
  );
}

describe('ChartTypePage', () => {
  it('renders the slope chart page with guidance and a live chart', () => {
    const { container } = renderType('/charts/slope');
    expect(screen.getByRole('heading', { level: 1, name: 'Slope chart' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toContain(
      'Change over time',
    );
    expect(screen.getByRole('link', { name: /Make a slope chart/ }).getAttribute('href')).toBe(
      '/app/studio?type=slope',
    );
    expect(screen.getByRole('button', { name: 'Copy spec' })).toBeTruthy();
    expect(container.querySelector('.ct-chart svg')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Try a bump chart/ }).getAttribute('href')).toBe(
      '/charts/bump',
    );
    expect(container.querySelectorAll('.ct-shape tbody tr')).toHaveLength(3);
    expect(document.title).toBe('Slope chart — Plotlume');
  });

  it('toggles the data table and dark mode', () => {
    const { container } = renderType('/charts/bar');
    expect(container.querySelector('.ct-table')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Data table' }));
    expect(container.querySelector('.ct-table')).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: 'Dark mode' }));
    expect(container.querySelector('.ct-chart')!.getAttribute('data-theme')).toBe('dark');
  });

  it('shows the not found page for an unknown type', () => {
    renderType('/charts/spiral');
    expect(screen.queryByRole('heading', { name: /chart$/ })).toBeNull();
    expect(isChartType('spiral')).toBe(false);
    expect(isChartType('kpi')).toBe(true);
  });
});
