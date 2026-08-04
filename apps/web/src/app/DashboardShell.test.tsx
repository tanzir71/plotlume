import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import type { RuntimeConfig } from '../config/runtime';
import { ThemeProvider } from '../theme/ThemeProvider';
import { AuthRuntimeProvider } from '../auth/AuthRuntime';
import { DashboardShell } from './DashboardShell';

const config: RuntimeConfig = {
  previewMode: 'fixture',
  apiBaseUrl: null,
  billingEnabled: false,
  clerkPublishableKey: null,
  checkoutUrls: { starter: null, growth: null, scale: null },
};

function renderShell() {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={['/app/playground']}>
        <AuthRuntimeProvider
          value={{
            status: 'fixture',
            user: { displayName: 'Amina Rahman', initials: 'AR' },
          }}
        >
          <DashboardShell config={config}>Dashboard</DashboardShell>
        </AuthRuntimeProvider>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('DashboardShell mobile navigation', () => {
  it('mounts an isolated modal drawer and manages focus and Escape', async () => {
    const user = userEvent.setup();
    renderShell();
    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe('dashboard-mobile-navigation');
    expect(document.getElementById('dashboard-mobile-navigation')).toBeNull();

    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const drawer = screen.getByRole('dialog', { name: 'Mobile dashboard navigation' });
    expect(drawer.getAttribute('aria-modal')).toBe('true');
    expect(document.querySelector('.desktop-sidebar')?.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('.desktop-sidebar')?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.dashboard-main')?.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('.dashboard-main')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getAllByRole('button', { name: 'Close navigation' })[1]?.tabIndex).toBe(-1);
    expect(document.activeElement).toBe(
      within(drawer).getByRole('button', { name: 'Close navigation' }),
    );

    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(within(drawer).getByRole('link', { name: 'Billing' }));
    await user.keyboard('{Tab}');
    expect(document.activeElement).toBe(
      within(drawer).getByRole('button', { name: 'Close navigation' }),
    );

    await user.keyboard('{Escape}');
    expect(document.getElementById('dashboard-mobile-navigation')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(document.querySelector('.dashboard-main')?.hasAttribute('inert')).toBe(false);
  });

  it.each([
    [
      'close button',
      async (user: ReturnType<typeof userEvent.setup>, drawer: HTMLElement) => {
        await user.click(within(drawer).getByRole('button', { name: 'Close navigation' }));
      },
    ],
    [
      'scrim',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(screen.getAllByRole('button', { name: 'Close navigation' })[1]!);
      },
    ],
    [
      'route change',
      async (user: ReturnType<typeof userEvent.setup>, drawer: HTMLElement) => {
        await user.click(within(drawer).getByRole('link', { name: 'API keys' }));
      },
    ],
  ])('restores trigger focus after %s', async (_name, close) => {
    const user = userEvent.setup();
    renderShell();
    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    await user.click(trigger);
    const drawer = screen.getByRole('dialog', { name: 'Mobile dashboard navigation' });
    await close(user, drawer);
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(screen.queryByRole('dialog', { name: 'Mobile dashboard navigation' })).toBeNull();
  });
});
