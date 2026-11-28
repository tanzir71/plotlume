import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { DashboardShell } from '../app/DashboardShell';
import { PublicShell } from '../components/PublicShell';
import type { RuntimeConfig } from '../config/runtime';
import { ThemeProvider } from '../theme/ThemeProvider';
import { AuthRuntimeProvider, ProtectedApp } from './AuthRuntime';

const liveConfig: RuntimeConfig = {
  previewMode: 'live',
  apiBaseUrl: 'https://api.example',
  billingEnabled: false,
  clerkPublishableKey: 'pk_test_example',
  checkoutUrls: { starter: null, growth: null, scale: null },
};

function providers(
  value: Parameters<typeof AuthRuntimeProvider>[0]['value'],
  child: React.ReactNode,
) {
  return (
    <ThemeProvider>
      <MemoryRouter initialEntries={['/app/playground']}>
        <AuthRuntimeProvider value={value}>{child}</AuthRuntimeProvider>
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('authentication runtime UI', () => {
  it('invokes Clerk sign-in from public actions and protects signed-out app routes', async () => {
    const openSignIn = vi.fn();
    const user = userEvent.setup();
    render(
      providers(
        { status: 'signed-out', openSignIn },
        <>
          <PublicShell>
            <span>Public content</span>
          </PublicShell>
          <ProtectedApp>
            <span>Secret dashboard</span>
          </ProtectedApp>
        </>,
      ),
    );

    await user.click(screen.getAllByRole('button', { name: 'Sign in' })[0]!);
    expect(openSignIn).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: /Open studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.queryByText('Secret dashboard')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Sign in to Plotlume' })).toBeTruthy();
  });

  it('uses the live Clerk identity and sign-out control without fixture credits', async () => {
    const signOut = vi.fn();
    const user = userEvent.setup();
    render(
      providers(
        {
          status: 'signed-in',
          user: { displayName: 'Tanzir Rahman', initials: 'TR' },
          signOut,
          userButton: <button aria-label="Clerk account menu">TR</button>,
        },
        <DashboardShell config={liveConfig}>
          <span>Dashboard content</span>
        </DashboardShell>,
      ),
    );

    expect(screen.getByText('Tanzir Rahman')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clerk account menu' })).toBeTruthy();
    expect(screen.queryByText('Amina Rahman')).toBeNull();
    expect(screen.queryByText('48 credits')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
