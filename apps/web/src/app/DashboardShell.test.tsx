import { render, screen } from '@testing-library/react';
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
  it('mounts the drawer only while open and manages focus and Escape', async () => {
    const user = userEvent.setup();
    renderShell();
    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe('dashboard-mobile-navigation');
    expect(document.getElementById('dashboard-mobile-navigation')).toBeNull();

    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('dashboard-mobile-navigation')).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getAllByRole('button', { name: 'Close navigation' })[0],
    );

    await user.keyboard('{Escape}');
    expect(document.getElementById('dashboard-mobile-navigation')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
