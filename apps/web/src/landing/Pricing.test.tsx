import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { Pricing } from './Pricing';

describe('Pricing', () => {
  it('shows the free start and the three prepaid packs without a subscription', () => {
    const { container } = renderPage(<Pricing />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['1,000 credits', '$29', '4,000 credits', '$79', '12,000 credits']) {
      expect(screen.getByText(copy)).toBeTruthy();
    }
    expect(screen.getAllByText('$9')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Start free' }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('link', { name: 'Buy credits' }).getAttribute('href')).toBe(
      '/app/billing',
    );
    expect(container.textContent).toContain('Flash mode uses 1× credits, Pro mode 4×.');
    expect(container.textContent).not.toMatch(/per month|\/mo/);
  });

  it('uses a level-one heading on the pricing page', () => {
    renderPage(<Pricing headingLevel={1} />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
  });
});
