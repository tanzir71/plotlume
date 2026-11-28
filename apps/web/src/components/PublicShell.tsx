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
  { label: 'Product', to: '/#product' },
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
      { label: 'Studio', to: '/app/studio' },
      { label: 'Gallery', to: '/gallery' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Changelog', href: `${GITHUB_URL}/releases` },
    ],
  },
  {
    title: 'Developers',
    links: [
      { label: 'Docs', to: '/docs' },
      { label: 'Chart spec', to: '/charts/line' },
      { label: 'GitHub', href: GITHUB_URL },
      { label: 'Embed component', href: `${GITHUB_URL}/tree/main/packages/embed` },
    ],
  },
  {
    title: 'Compare',
    links: [
      { label: 'vs Datawrapper', to: '/#compare' },
      { label: 'vs Flourish', to: '/#compare' },
      { label: 'vs Tako', to: '/#compare' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Privacy', to: '/privacy' },
      { label: 'Terms', to: '/terms' },
      { label: 'Status', to: '/status' },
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
            {column.links.map((link) =>
              'to' in link ? (
                <Link key={link.label} to={link.to}>
                  {link.label}
                </Link>
              ) : (
                <a key={link.label} href={link.href}>
                  {link.label}
                </a>
              ),
            )}
          </nav>
        ))}
      </div>
      <div className="site-footer-base">
        <span>© 2026 Plotlume</span>
        <Link to="/status" className="site-status">
          <span aria-hidden="true" />
          All systems normal
        </Link>
      </div>
    </footer>
  );
}
