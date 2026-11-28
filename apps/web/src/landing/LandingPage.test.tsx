import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { LandingPage } from './LandingPage';

describe('LandingPage', () => {
  it('renders the sections in the design order', () => {
    const { container } = renderPage(<LandingPage />);
    const sections = [...container.querySelectorAll('main > section')].map((s) =>
      s.getAttribute('aria-labelledby'),
    );
    expect(sections).toEqual([
      'hero-title',
      'chart-types-title',
      'destinations-title',
      'receipts-title',
      'action-title',
      'agents-title',
      'open-spec-title',
      'comparison-title',
      'pricing-title',
      'questions-title',
      'final-cta-title',
    ]);
    expect(screen.getByRole('heading', { level: 1, name: 'Charts you can commit.' })).toBeTruthy();
    expect(document.title).toBe('Plotlume — Charts you can commit');
  });
});
