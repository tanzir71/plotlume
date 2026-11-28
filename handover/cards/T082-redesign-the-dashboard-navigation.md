# T082: Redesign the dashboard navigation

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T082 (build), phase 12 |
| Depends on | S008 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R18 |

**Create:** `apps/web/src/app/dashboard-shell.css`

**Modify:** `apps/web/src/app/DashboardShell.tsx`, `apps/web/src/app/DashboardShell.test.tsx`

**Read only:** `apps/web/src/design/samples.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T082`):

1. `pnpm --filter @plotlume/web test src/app/DashboardShell.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/app/DashboardShell.tsx apps/web/src/app/dashboard-shell.css apps/web/src/app/DashboardShell.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The dashboard sidebar lists Charts, Data sources, Action runs, Agents (MCP), API keys and Usage & billing, ends with a credits card, and the top bar has a New chart button.

## Context

Module web-dashboard. The mobile drawer, focus trap and inert handling stay exactly as they are. The playground route keeps working but leaves the navigation. The credits card shows the fixture balance in fixture mode and links to billing in live mode.

## Contracts (do not modify)

```ts
// apps/web/src/auth/AuthRuntime.tsx
export function useAuthRuntime(): AuthRuntimeValue;
```

```ts
// apps/web/src/components/Brand.tsx
export function Wordmark({ compact = false }: { compact?: boolean });
```

```ts
// apps/web/src/config/runtime.ts
export interface RuntimeConfig {
  previewMode: 'fixture' | 'live';
  apiBaseUrl: string | null;
  billingEnabled: boolean;
  clerkPublishableKey: string | null;
  checkoutUrls: {
    starter: string | null;
    growth: string | null;
    scale: string | null;
  };
}
```

```ts
// apps/web/src/design/samples.ts
/** Fixture account balance shown in fixture preview mode. */
export const FIXTURE_CREDITS = { left: 842, granted: 1000 } as const;
```

```ts
// apps/web/src/design/ui.tsx
export function ButtonLink({
  to,
  href,
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
}: ButtonLinkProps);
```

```ts
// apps/web/src/theme/ThemeProvider.tsx
export function ThemeControl({ label = 'Theme' }: { label?: string });

export function useTheme(): ThemeContextValue;
```

## Current state

- `apps/web/src/app/dashboard-shell.css` does not exist yet.
- `apps/web/src/app/DashboardShell.tsx` exists; the steps below change it exactly as shown.
- `apps/web/src/app/DashboardShell.test.tsx` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Replace the whole content of `apps/web/src/app/DashboardShell.tsx` with exactly this content:

```tsx
import {
  BookOpen,
  Bot,
  Database,
  GitBranch,
  LineChart,
  Lock,
  Menu,
  Plus,
  Receipt,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { useAuthRuntime } from '../auth/AuthRuntime';
import { Wordmark } from '../components/Brand';
import type { RuntimeConfig } from '../config/runtime';
import { FIXTURE_CREDITS } from '../design/samples';
import { ButtonLink } from '../design/ui';
import { ThemeControl, useTheme } from '../theme/ThemeProvider';
import './dashboard-shell.css';

const navigation = [
  { to: '/app/charts', label: 'Charts', icon: LineChart },
  { to: '/app/data', label: 'Data sources', icon: Database },
  { to: '/app/action', label: 'Action runs', icon: GitBranch },
  { to: '/app/agents', label: 'Agents (MCP)', icon: Bot },
  { to: '/app/api-keys', label: 'API keys', icon: Lock },
  { to: '/app/billing', label: 'Usage & billing', icon: Receipt },
];

const titles: Record<string, string> = {
  '/app/playground': 'Playground',
  '/app/charts': 'Charts',
  '/app/data': 'Data sources',
  '/app/action': 'Action runs',
  '/app/agents': 'Agents',
  '/app/api-keys': 'API keys',
  '/app/usage': 'Usage',
  '/app/billing': 'Usage & billing',
};

/** Sidebar credits card. Fixture mode shows the fixture balance; live mode links to the billing page. */
function CreditsCard({ fixture }: { fixture: boolean }) {
  const share = Math.round((FIXTURE_CREDITS.left / FIXTURE_CREDITS.granted) * 100);
  return (
    <div className="shell-credits">
      <div className="shell-credits-head">
        <span>Credits</span>
        <Link to="/app/billing">Buy credits</Link>
      </div>
      {fixture ? (
        <>
          <div
            className="shell-credits-bar"
            role="meter"
            aria-label="Credits left"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={share}
          >
            <span style={{ width: `${share}%` }} />
          </div>
          <small className="pl-mono-s">{`${FIXTURE_CREDITS.left.toLocaleString('en-US')} of ${FIXTURE_CREDITS.granted.toLocaleString('en-US')} left`}</small>
        </>
      ) : (
        <small className="pl-body-s pl-muted">Prepaid packs, no subscription.</small>
      )}
    </div>
  );
}
const mobileNavigationQuery = '(max-width: 760px)';

function SidebarContent({
  mobile,
  closeButtonRef,
  onClose,
}: {
  mobile: boolean;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
  onClose: (restoreFocus?: boolean) => void;
}) {
  const auth = useAuthRuntime();
  const fixture = auth.status === 'fixture';
  const user = auth.user;
  return (
    <>
      <div className="sidebar-brand">
        <Wordmark />
        {mobile ? (
          <button
            ref={closeButtonRef}
            className="icon-button"
            onClick={() => onClose(true)}
            aria-label="Close navigation"
          >
            <X />
          </button>
        ) : null}
      </div>
      <nav aria-label={mobile ? 'Mobile dashboard navigation' : 'Dashboard navigation'}>
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={() => onClose(mobile)}>
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <CreditsCard fixture={fixture} />
      <div className="user-footer">
        {fixture ? <span>{user?.initials ?? 'AR'}</span> : auth.userButton}
        <div>
          <strong>{user?.displayName ?? 'Plotlume user'}</strong>
          <small>{fixture ? 'Fixture account' : 'Signed in'}</small>
          {!fixture && auth.signOut ? (
            <button className="sign-out-button" type="button" onClick={() => void auth.signOut?.()}>
              Sign out
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}

export function DashboardShell({
  children,
  config,
}: {
  children: ReactNode;
  config: RuntimeConfig;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { resolvedTheme } = useTheme();
  const auth = useAuthRuntime();
  const location = useLocation();
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const desktopSidebarRef = useRef<HTMLElement>(null);
  const restoreFocusRef = useRef<'trigger' | 'desktop' | null>(null);

  const closeMenu = useCallback((restoreFocus = false) => {
    if (restoreFocus) restoreFocusRef.current = 'trigger';
    setMenuOpen(false);
  }, []);
  const closeMenuForDesktop = useCallback(() => {
    restoreFocusRef.current = 'desktop';
    setMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      const restoreTarget = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (restoreTarget === 'trigger') {
        openButtonRef.current?.focus();
      } else if (restoreTarget === 'desktop') {
        desktopSidebarRef.current
          ?.querySelector<HTMLElement>('a[aria-current="page"], a[href]')
          ?.focus();
      }
      return;
    }
    closeButtonRef.current?.focus();
    const mobileMedia = window.matchMedia(mobileNavigationQuery);
    const onMediaChange = (event: MediaQueryListEvent) => {
      if (!event.matches) closeMenuForDesktop();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (event.key !== 'Tab') return;
      const drawer = mobileDrawerRef.current;
      if (!drawer) return;
      const focusable = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !drawer.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    mobileMedia.addEventListener('change', onMediaChange);
    document.addEventListener('keydown', onKeyDown);
    if (!mobileMedia.matches) closeMenuForDesktop();
    return () => {
      mobileMedia.removeEventListener('change', onMediaChange);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [closeMenu, closeMenuForDesktop, menuOpen]);

  return (
    <div
      className="dashboard"
      data-theme={resolvedTheme}
      data-testid="application-root"
      data-preview-mode={config.previewMode}
      data-api-access={config.apiBaseUrl === null ? 'disabled' : 'enabled'}
      data-billing-access={config.billingEnabled ? 'enabled' : 'disabled'}
    >
      <aside
        ref={desktopSidebarRef}
        className="dashboard-sidebar desktop-sidebar"
        inert={menuOpen}
        aria-hidden={menuOpen ? true : undefined}
      >
        <SidebarContent mobile={false} onClose={closeMenu} />
      </aside>
      {menuOpen ? (
        <>
          <aside
            ref={mobileDrawerRef}
            id="dashboard-mobile-navigation"
            className="dashboard-sidebar mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile dashboard navigation"
          >
            <SidebarContent mobile closeButtonRef={closeButtonRef} onClose={closeMenu} />
          </aside>
          <button
            className="drawer-scrim"
            aria-label="Close navigation"
            tabIndex={-1}
            onClick={() => closeMenu(true)}
          />
        </>
      ) : null}
      <div className="dashboard-main" inert={menuOpen} aria-hidden={menuOpen ? true : undefined}>
        <header className="dashboard-topbar">
          <button
            ref={openButtonRef}
            className="mobile-only icon-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            aria-controls="dashboard-mobile-navigation"
          >
            <Menu />
          </button>
          <strong>{titles[location.pathname] ?? 'Plotlume'}</strong>
          <div>
            {auth.status === 'fixture' ? <span>{`${FIXTURE_CREDITS.left} credits`}</span> : null}
            <ButtonLink to="/app/studio" size="s" icon={<Plus size={14} aria-hidden="true" />}>
              New chart
            </ButtonLink>
            <ThemeControl />
            <a href="/docs">
              Docs <BookOpen />
            </a>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
```

2. Create `apps/web/src/app/dashboard-shell.css` with exactly this content:

```css
.dashboard {
  background: var(--pl-canvas);
}
.dashboard-sidebar {
  border-right: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.dashboard-sidebar nav a {
  border-radius: var(--pl-radius-md);
  color: var(--pl-text-2);
  font-size: 14px;
}
.dashboard-sidebar nav a.active {
  background: var(--pl-sunken);
  color: var(--pl-text);
}
.dashboard-sidebar nav svg {
  width: 16px;
  height: 16px;
}
.shell-credits {
  display: grid;
  gap: 8px;
  margin: auto 12px 12px;
  padding: 12px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  font-size: 13px;
}
.shell-credits-head {
  display: flex;
  justify-content: space-between;
}
.shell-credits-head a {
  color: var(--pl-brand);
  text-decoration: none;
}
.shell-credits-bar {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--pl-sunken);
}
.shell-credits-bar span {
  display: block;
  height: 100%;
  background: var(--pl-brand);
}
.shell-credits small {
  color: var(--pl-text-2);
}
.dashboard-topbar {
  border-bottom: 1px solid var(--pl-border);
  background: var(--pl-canvas);
}
.dashboard-topbar > div {
  display: flex;
  align-items: center;
  gap: 12px;
}

@media (max-width: 760px) {
  .dashboard-topbar > div > span,
  .dashboard-topbar > div > a[href='/docs'] {
    display: none;
  }
}
```

3. In `apps/web/src/app/DashboardShell.test.tsx`, replace this block (it occurs exactly once):

```tsx
<MemoryRouter initialEntries={['/app/playground']}>
```

   with this block:

```tsx
<MemoryRouter initialEntries={['/app/charts']}>
```

4. In `apps/web/src/app/DashboardShell.test.tsx`, replace this block (it occurs exactly once):

```tsx
describe('DashboardShell mobile navigation', () => {
```

   with this block:

```tsx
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
```

5. In `apps/web/src/app/DashboardShell.test.tsx`, replace this block (it occurs exactly once):

```tsx
    expect(document.activeElement).toBe(within(drawer).getByRole('link', { name: 'Billing' }));
```

   with this block:

```tsx
    expect(document.activeElement).toBe(within(drawer).getByRole('link', { name: 'Buy credits' }));
```

6. In `apps/web/src/app/DashboardShell.test.tsx`, replace this block (it occurs exactly once):

```tsx
      within(desktopSidebar).getByRole('link', { name: 'Playground' }),
```

   with this block:

```tsx
      within(desktopSidebar).getByRole('link', { name: 'Charts' }),
```

7. Run `pnpm exec prettier --write apps/web/src/app/DashboardShell.tsx apps/web/src/app/dashboard-shell.css apps/web/src/app/DashboardShell.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "lists the six app sections, the credits card and the new chart button" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists the six app sections, the credits card and the new chart button")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T082`.
The last line must be `GATE PASS T082`. On `GATE FAIL T082 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not change the drawer focus, Escape or media query logic.

## Done when

- `verify.ps1 -Card T082` prints `GATE PASS T082`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T082: Redesign the dashboard navigation
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
