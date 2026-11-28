# T053: Redesign the public header and footer

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T053 (build), phase 9 |
| Depends on | C8 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/components/public-shell.css`, `apps/web/src/components/PublicShell.test.tsx`

**Modify:** `apps/web/src/components/PublicShell.tsx`, `apps/web/src/auth/AuthRuntime.test.tsx`

**Read only:** `apps/web/src/auth/AuthRuntime.tsx`, `apps/web/src/theme/ThemeProvider.tsx`, `apps/web/src/components/Brand.tsx`, `apps/web/src/design/ui.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T053`):

1. `pnpm --filter @plotlume/web test src/components/PublicShell.test.tsx src/auth/AuthRuntime.test.tsx` -> exit 0, output contains `Tests  5 passed (5)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/components/PublicShell.tsx apps/web/src/components/public-shell.css apps/web/src/components/PublicShell.test.tsx apps/web/src/auth/AuthRuntime.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Every public page uses the Figma navigation bar (Product, Docs, Gallery, Pricing, Changelog, GitHub, theme, Sign in, Open studio) and the four-column footer with the status line.

## Context

Module web-shell. The planner foundation in `apps/web/src/design/` (tokens, `ButtonLink`) is already in the repo. `PublicShell` keeps its props (`children`, `docs`) and its exports, and adds `GITHUB_URL`. The old "Get API key" button is gone: signed-out visitors use "Sign in", and "Open studio" links to `/app/studio`, which the app protects. `AuthRuntime.test.tsx` changes to match.

## Contracts (do not modify)

```ts
// apps/web/src/auth/AuthRuntime.tsx
export function useAuthRuntime(): AuthRuntimeValue;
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

```ts
// apps/web/src/components/Brand.tsx
export function Wordmark({ compact = false }: { compact?: boolean });
```

## Current state

- `apps/web/src/components/public-shell.css` does not exist yet.
- `apps/web/src/components/PublicShell.test.tsx` does not exist yet.
- `apps/web/src/components/PublicShell.tsx` exists; the steps below change it exactly as shown.
- `apps/web/src/auth/AuthRuntime.test.tsx` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Replace the whole content of `apps/web/src/components/PublicShell.tsx` with exactly this content:

```tsx
import { ArrowRight, GitBranch } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { useAuthRuntime } from '../auth/AuthRuntime';
import { ButtonLink } from '../design/ui';
import { ThemeControl, useTheme } from '../theme/ThemeProvider';
import { Wordmark } from './Brand';
import './public-shell.css';

export const GITHUB_URL = 'https://github.com/plotlume/plotlume';

const productLinks = [
  { label: 'Product', href: '/#product' },
  { label: 'Docs', to: '/docs' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Changelog', href: `${GITHUB_URL}/releases` },
] as const;

const docsLinks = [
  { label: 'Docs', to: '/docs' },
  { label: 'API reference', href: '#api-reference' },
  { label: 'Examples', href: '#examples' },
] as const;

function NavItems({ docs }: { docs: boolean }) {
  return (
    <>
      {(docs ? docsLinks : productLinks).map((link) =>
        'to' in link ? (
          <NavLink key={link.label} to={link.to}>
            {link.label}
          </NavLink>
        ) : (
          <a key={link.label} href={link.href}>
            {link.label}
          </a>
        ),
      )}
    </>
  );
}

function SignIn() {
  const auth = useAuthRuntime();
  if (auth.status === 'fixture' || auth.status === 'signed-in') {
    return (
      <NavLink to="/app/studio" className="site-text-link">
        {auth.status === 'signed-in' ? 'Dashboard' : 'Sign in'}
      </NavLink>
    );
  }
  return (
    <button
      type="button"
      className="site-text-link"
      onClick={auth.openSignIn}
      disabled={auth.status !== 'signed-out'}
    >
      Sign in
    </button>
  );
}

/** Public site frame: the Figma navigation bar above every marketing and docs page. */
export function PublicShell({ children, docs = false }: { children: ReactNode; docs?: boolean }) {
  const { resolvedTheme } = useTheme();
  return (
    <div className="public-shell" data-theme={resolvedTheme}>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="site-brand" aria-label="Plotlume home">
            <Wordmark />
          </Link>
          <nav aria-label="Primary navigation" className="site-nav">
            <NavItems docs={docs} />
          </nav>
          <div className="site-actions">
            <a className="site-text-link site-github" href={GITHUB_URL}>
              <GitBranch size={15} aria-hidden="true" />
              GitHub
            </a>
            <ThemeControl />
            <span className="site-signin">
              <SignIn />
            </span>
            <ButtonLink
              to="/app/studio"
              size="s"
              icon={<ArrowRight size={14} aria-hidden="true" />}
            >
              Open studio
            </ButtonLink>
            <details className="site-menu">
              <summary>Menu</summary>
              <nav aria-label="Mobile navigation">
                <NavItems docs={docs} />
                <a href={GITHUB_URL}>GitHub</a>
                <SignIn />
              </nav>
            </details>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

const footerColumns = [
  {
    title: 'Product',
    links: [
      { label: 'Studio', href: '/app/studio' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Changelog', href: `${GITHUB_URL}/releases` },
    ],
  },
  {
    title: 'Developers',
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'Chart spec', href: '/charts/line' },
      { label: 'GitHub', href: GITHUB_URL },
      { label: 'Embed component', href: `${GITHUB_URL}/tree/main/packages/embed` },
    ],
  },
  {
    title: 'Compare',
    links: [
      { label: 'vs Datawrapper', href: '/#compare' },
      { label: 'vs Flourish', href: '/#compare' },
      { label: 'vs Tako', href: '/#compare' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'Status', href: '/status' },
    ],
  },
] as const;

export function PublicFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Wordmark />
          <p>AI charts you can commit, built on an open spec.</p>
        </div>
        {footerColumns.map((column) => (
          <nav key={column.title} aria-label={`${column.title} links`}>
            <h2>{column.title}</h2>
            {column.links.map((link) => (
              <a key={link.label} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <div className="site-footer-base">
        <span>© 2026 Plotlume</span>
        <a href="/status" className="site-status">
          <span aria-hidden="true" />
          All systems normal
        </a>
      </div>
    </footer>
  );
}
```

2. Create `apps/web/src/components/public-shell.css` with exactly this content:

```css
.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid var(--pl-border);
  background: color-mix(in srgb, var(--pl-canvas) 92%, transparent);
  backdrop-filter: blur(8px);
}
.site-header-inner {
  display: flex;
  align-items: center;
  gap: 40px;
  max-width: 1376px;
  height: 64px;
  margin: 0 auto;
  padding: 0 32px;
}
.site-brand {
  display: inline-flex;
  color: var(--pl-text);
  text-decoration: none;
}
.site-nav {
  display: flex;
  gap: 28px;
}
.site-nav a,
.site-menu nav a {
  color: var(--pl-text-2);
  font-size: 14px;
  text-decoration: none;
}
.site-nav a:hover,
.site-nav a.active {
  color: var(--pl-text);
}
.site-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-left: auto;
}
.site-text-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: none;
  color: var(--pl-text);
  font: inherit;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
}
.site-menu {
  display: none;
  position: relative;
}
.site-menu summary {
  list-style: none;
  font-size: 14px;
  cursor: pointer;
}
.site-menu nav {
  position: absolute;
  right: 0;
  top: 32px;
  display: grid;
  gap: 12px;
  min-width: 180px;
  padding: 16px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow);
}

@media (max-width: 960px) {
  .site-nav,
  .site-github,
  .site-actions .theme-control {
    display: none;
  }
  .site-menu {
    display: block;
  }
  .site-header-inner {
    gap: 16px;
    padding: 0 20px;
  }
}

.site-footer {
  border-top: 1px solid var(--pl-border);
  background: var(--pl-canvas);
}
.site-footer-inner {
  display: grid;
  grid-template-columns: 2fr repeat(4, 1fr);
  gap: 32px;
  max-width: var(--pl-container);
  margin: 0 auto;
  padding: 56px 32px 40px;
}
.site-footer-brand p {
  max-width: 260px;
  margin: 12px 0 0;
  color: var(--pl-text-2);
  font-size: 14px;
  line-height: 22px;
}
.site-footer nav {
  display: grid;
  align-content: start;
  gap: 10px;
}
.site-footer h2 {
  margin: 0 0 4px;
  color: var(--pl-text);
  font-size: 13px;
  font-weight: 600;
}
.site-footer nav a {
  color: var(--pl-text-2);
  font-size: 14px;
  text-decoration: none;
}
.site-footer nav a:hover {
  color: var(--pl-text);
}
.site-footer-base {
  display: flex;
  justify-content: space-between;
  max-width: var(--pl-container);
  margin: 0 auto;
  padding: 20px 32px 32px;
  border-top: 1px solid var(--pl-border);
  color: var(--pl-text-3);
  font-size: 13px;
}
.site-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--pl-text-2);
  text-decoration: none;
}
.site-status span {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--pl-positive);
}

@media (max-width: 760px) {
  .site-footer-inner {
    grid-template-columns: 1fr 1fr;
    padding: 40px 20px 24px;
  }
  .site-footer-brand {
    grid-column: 1 / -1;
  }
  .site-footer-base {
    padding: 16px 20px 24px;
  }
}
.site-actions .theme-control select {
  max-width: none;
  height: 32px;
  padding: 0 24px 0 10px;
  border-color: var(--pl-border-strong);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  color: var(--pl-text-2);
  font-size: 13px;
}

@media (max-width: 480px) {
  .site-header-inner {
    gap: 12px;
    padding: 0 16px;
  }
  .site-actions {
    gap: 10px;
  }
  .site-signin {
    display: none;
  }
}
@media (max-width: 400px) {
  .site-actions .pl-btn svg {
    display: none;
  }
}
```

3. Create `apps/web/src/components/PublicShell.test.tsx` with exactly this content:

```tsx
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
```

4. In `apps/web/src/auth/AuthRuntime.test.tsx`, replace this block (it occurs exactly once):

```tsx
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await user.click(screen.getByRole('button', { name: 'Get API key' }));
    expect(openSignIn).toHaveBeenCalledTimes(2);
```

   with this block:

```tsx
    await user.click(screen.getAllByRole('button', { name: 'Sign in' })[0]!);
    expect(openSignIn).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: /Open studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
```

5. Run `pnpm exec prettier --write apps/web/src/components/PublicShell.tsx apps/web/src/components/public-shell.css apps/web/src/components/PublicShell.test.tsx apps/web/src/auth/AuthRuntime.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the product navigation, GitHub and the studio call to action" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the product navigation, GitHub and the studio call to action")
- WHEN the behaviour in "switches to docs links on docs pages" is exercised THE SYSTEM SHALL do what that test asserts. (test: "switches to docs links on docs pages")
- WHEN the behaviour in "renders four footer columns and the status link" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders four footer columns and the status link")
- WHEN the behaviour in "invokes Clerk sign-in from public actions and protects signed-out app routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "invokes Clerk sign-in from public actions and protects signed-out app routes")
- WHEN the behaviour in "uses the live Clerk identity and sign-out control without fixture credits" is exercised THE SYSTEM SHALL do what that test asserts. (test: "uses the live Clerk identity and sign-out control without fixture credits")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T053`.
The last line must be `GATE PASS T053`. On `GATE FAIL T053 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not change `ThemeControl`, `useAuthRuntime` or `Wordmark`; only import them.

## Done when

- `verify.ps1 -Card T053` prints `GATE PASS T053`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T053: Redesign the public header and footer
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
