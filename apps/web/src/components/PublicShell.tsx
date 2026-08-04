import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

import { useAuthRuntime } from '../auth/AuthRuntime';
import { ThemeControl, useTheme } from '../theme/ThemeProvider';
import { Wordmark } from './Brand';

export function PublicShell({ children, docs = false }: { children: ReactNode; docs?: boolean }) {
  const { resolvedTheme } = useTheme();
  const auth = useAuthRuntime();
  const getKey =
    auth.status === 'fixture' || auth.status === 'signed-in' ? (
      <NavLink to="/app/api-keys" className="button primary small">
        Get API key
      </NavLink>
    ) : (
      <button
        type="button"
        className="button primary small"
        onClick={auth.openSignIn}
        disabled={auth.status !== 'signed-out'}
      >
        Get API key
      </button>
    );
  return (
    <div className="public-shell" data-theme={resolvedTheme}>
      <header className={`public-header ${docs ? 'docs-header' : ''}`}>
        <NavLink to="/" className="brand-link" aria-label="Plotlume home">
          <Wordmark />
        </NavLink>
        <nav aria-label="Primary navigation">
          {docs ? (
            <>
              <NavLink to="/docs">Docs</NavLink>
              <a href="#api-reference">API reference</a>
              <a href="#examples">Examples</a>
            </>
          ) : (
            <>
              <a href="/#product">Product</a>
              <NavLink to="/docs">Docs</NavLink>
              <NavLink to="/pricing">Pricing</NavLink>
            </>
          )}
        </nav>
        <div className="header-actions">
          <ThemeControl />
          {docs ? (
            <span className="doc-search">
              ⌕&nbsp; Search docs… <kbd>/</kbd>
            </span>
          ) : auth.status === 'fixture' ? (
            <NavLink to="/app/playground" className="text-link">
              Sign in
            </NavLink>
          ) : auth.status === 'signed-in' ? (
            <NavLink to="/app/playground" className="text-link">
              Dashboard
            </NavLink>
          ) : (
            <button
              type="button"
              className="text-link auth-text-button"
              onClick={auth.openSignIn}
              disabled={auth.status !== 'signed-out'}
            >
              Sign in
            </button>
          )}
          {getKey}
        </div>
      </header>
      {children}
    </div>
  );
}

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <Wordmark />
      <nav aria-label="Footer navigation">
        <a href="/docs">Documentation</a>
        <a href="/pricing">Pricing</a>
        <a href="/app/playground">Playground</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/status">Status</a>
      </nav>
      <span>© 2026 Plotlume</span>
    </footer>
  );
}
