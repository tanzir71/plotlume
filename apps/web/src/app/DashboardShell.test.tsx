import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
      <MemoryRouter initialEntries={['/app/charts']}>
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

function mobileViewportMedia() {
  let mobile = true;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mobileQuery = {
    get matches() {
      return mobile;
    },
    media: '(max-width: 760px)',
    onchange: null,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.delete(listener),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as MediaQueryList;
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) =>
      query === mobileQuery.media
        ? mobileQuery
        : ({
            ...mobileQuery,
            matches: false,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          } as unknown as MediaQueryList),
    ),
  );
  return {
    leaveMobile() {
      mobile = false;
      const event = { matches: false, media: mobileQuery.media } as MediaQueryListEvent;
      for (const listener of listeners) listener(event);
    },
  };
}

let viewport: ReturnType<typeof mobileViewportMedia>;

beforeEach(() => {
  viewport = mobileViewportMedia();
});
afterEach(() => vi.unstubAllGlobals());

describe('DashboardShell navigation', () => {
  it('lists the six app sections, the credits card and the new chart button', () => {
    renderShell();
    const nav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Charts',
      'Data sources',
      'Action runs',
      'Agents (MCP)',
      'API keys',
      'Usage & billing',
    ]);
    expect(screen.getByText('842 of 1,000 left')).toBeTruthy();
    expect(screen.getByRole('meter', { name: 'Credits left' }).getAttribute('aria-valuenow')).toBe(
      '84',
    );
    expect(screen.getByRole('link', { name: /New chart/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
  });
});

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
    expect(document.activeElement).toBe(within(drawer).getByRole('link', { name: 'Buy credits' }));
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

  it('releases modal isolation and focuses desktop navigation when leaving mobile', async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(screen.getByRole('dialog', { name: 'Mobile dashboard navigation' })).toBeTruthy();
    expect(document.querySelector('.dashboard-main')?.hasAttribute('inert')).toBe(true);

    act(() => viewport.leaveMobile());

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Mobile dashboard navigation' })).toBeNull(),
    );
    expect(document.querySelector('.dashboard-main')?.hasAttribute('inert')).toBe(false);
    expect(document.querySelector('.dashboard-main')?.hasAttribute('aria-hidden')).toBe(false);
    const desktopSidebar = document.querySelector('.desktop-sidebar') as HTMLElement;
    expect(desktopSidebar.hasAttribute('inert')).toBe(false);
    expect(desktopSidebar.hasAttribute('aria-hidden')).toBe(false);
    expect(document.activeElement).toBe(
      within(desktopSidebar).getByRole('link', { name: 'Charts' }),
    );
  });
});
