import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { Hero, RENDERS_IN } from './Hero';

describe('Hero', () => {
  it('shows the headline, studio link and three verified findings', () => {
    renderPage(<Hero />);
    expect(screen.getByRole('heading', { level: 1, name: 'Charts you can commit.' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Open the studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByText('3 of 3 verified')).toBeTruthy();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3 + RENDERS_IN.length);
  });

  it('switches between the chart file and its spec, README and HTML', () => {
    const { container } = renderPage(<Hero />);
    expect(container.querySelector('.lp-hero-file svg')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'signups.plot.json' }));
    expect(screen.getByText('charts/signups.plot.json')).toBeTruthy();
    expect(container.querySelector('.lp-hero-file')!.textContent).toContain('"type"');
    fireEvent.click(screen.getByRole('tab', { name: 'README.md' }));
    expect(container.querySelector('.lp-hero-file')!.textContent).toContain(
      'prefers-color-scheme: dark',
    );
    fireEvent.click(screen.getByRole('tab', { name: 'index.html' }));
    expect(container.querySelector('.lp-hero-file')!.textContent).toContain('<plotlume-chart');
  });

  it('toggles the chart theme', () => {
    renderPage(<Hero />);
    const dark = screen.getByRole('button', { name: 'Dark' });
    fireEvent.click(dark);
    expect(dark.getAttribute('aria-pressed')).toBe('true');
  });
});
