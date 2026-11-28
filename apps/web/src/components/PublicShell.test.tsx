import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { GITHUB_URL, PublicFooter, PublicShell } from './PublicShell';

describe('PublicShell', () => {
  it('shows the product navigation, GitHub and the studio call to action', () => {
    renderPage(
      <PublicShell>
        <p>Body</p>
      </PublicShell>,
    );
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(within(nav).getByRole('link', { name: 'Pricing' }).getAttribute('href')).toBe(
      '/pricing',
    );
    expect(within(nav).getByRole('link', { name: 'Gallery' }).getAttribute('href')).toBe(
      '/gallery',
    );
    expect(screen.getAllByRole('link', { name: /GitHub/ })[0]!.getAttribute('href')).toBe(
      GITHUB_URL,
    );
    expect(screen.getByRole('link', { name: /Open studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('switches to docs links on docs pages', () => {
    renderPage(
      <PublicShell docs>
        <p>Docs body</p>
      </PublicShell>,
    );
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(within(nav).getByRole('link', { name: 'API reference' })).toBeTruthy();
    expect(within(nav).queryByRole('link', { name: 'Pricing' })).toBeNull();
  });

  it('renders four footer columns and the status link', () => {
    renderPage(<PublicFooter />);
    for (const name of ['Product links', 'Developers links', 'Compare links', 'Company links']) {
      expect(screen.getByRole('navigation', { name })).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: 'All systems normal' }).getAttribute('href')).toBe(
      '/status',
    );
  });
});
