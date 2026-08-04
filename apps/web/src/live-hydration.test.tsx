import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { AppContent } from './App';
import type { RuntimeConfig } from './config/runtime';

vi.mock('./auth/ClerkRuntime', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

const liveConfig: RuntimeConfig = {
  previewMode: 'live',
  apiBaseUrl: 'https://api.plotlume.com',
  billingEnabled: true,
  clerkPublishableKey: 'pk_live_usable_public_key',
  checkoutUrls: {
    starter: 'https://checkout.plotlume.com/1000',
    growth: 'https://checkout.plotlume.com/4000',
    scale: 'https://checkout.plotlume.com/12000',
  },
};

describe('live prerender hydration', () => {
  it('mounts Clerk only after a matching server and client provider tree hydrates', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const serverConfig = { ...liveConfig, clerkPublishableKey: null };
    container.innerHTML = renderToString(
      <MemoryRouter initialEntries={['/']}>
        <AppContent config={serverConfig} />
      </MemoryRouter>,
    );
    const recoverableErrors: unknown[] = [];
    let root: Root | undefined;

    await act(async () => {
      root = hydrateRoot(
        container,
        <MemoryRouter initialEntries={['/']}>
          <AppContent config={liveConfig} />
        </MemoryRouter>,
        { onRecoverableError: (error) => recoverableErrors.push(error) },
      );
      await Promise.resolve();
    });

    expect(recoverableErrors).toEqual([]);
    expect(container.textContent).toContain('Make your data impossible to miss.');

    await act(async () => root?.unmount());
    container.remove();
  });
});
