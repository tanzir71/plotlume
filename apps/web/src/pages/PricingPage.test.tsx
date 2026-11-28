import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { PricingPage } from './PricingPage';

describe('PricingPage', () => {
  it('shows the free start, the three packs and the questions without monthly plans', () => {
    const { container } = renderPage(<PricingPage />, '/pricing');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['1,000 credits', '4,000 credits', '12,000 credits'])
      expect(screen.getByText(copy)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Questions,\s*answered\./ })).toBeTruthy();
    expect(container.textContent).not.toMatch(/month/i);
    expect(document.title).toBe('Pricing — Plotlume');
  });
});
