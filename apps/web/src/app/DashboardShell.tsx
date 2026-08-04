import {
  BarChart3,
  BookOpen,
  CreditCard,
  KeyRound,
  Menu,
  Moon,
  PlaySquare,
  Sun,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { Wordmark } from '../components/Brand';
import type { RuntimeConfig } from '../config/runtime';

const navigation = [
  { to: '/app/playground', label: 'Playground', icon: PlaySquare },
  { to: '/app/charts', label: 'Charts', icon: BarChart3 },
  { to: '/app/api-keys', label: 'API keys', icon: KeyRound },
  { to: '/app/usage', label: 'Usage', icon: BarChart3 },
  { to: '/app/billing', label: 'Billing', icon: CreditCard },
];

const titles: Record<string, string> = {
  '/app/playground': 'Playground',
  '/app/charts': 'Charts',
  '/app/api-keys': 'API keys',
  '/app/usage': 'Usage',
  '/app/billing': 'Billing',
};

export function DashboardShell({
  children,
  config,
}: {
  children: ReactNode;
  config: RuntimeConfig;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const location = useLocation();
  const toggleTheme = () => setTheme((current) => (current === 'light' ? 'dark' : 'light'));

  return (
    <div
      className="dashboard"
      data-theme={theme}
      data-testid="application-root"
      data-preview-mode={config.previewMode}
      data-api-access={config.apiBaseUrl === null ? 'disabled' : 'enabled'}
      data-billing-access={config.billingEnabled ? 'enabled' : 'disabled'}
    >
      <aside className={menuOpen ? 'dashboard-sidebar is-open' : 'dashboard-sidebar'}>
        <div className="sidebar-brand">
          <Wordmark />
          <button
            className="mobile-only icon-button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X />
          </button>
        </div>
        <nav aria-label="Dashboard navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)}>
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="user-footer">
          <span>AR</span>
          <div>
            <strong>Amina Rahman</strong>
            <small>{config.previewMode === 'fixture' ? 'Fixture account' : 'Signed in'}</small>
          </div>
        </div>
      </aside>
      {menuOpen ? (
        <button
          className="drawer-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            className="mobile-only icon-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <strong>{titles[location.pathname] ?? 'Plotlume'}</strong>
          <div>
            <span>48 credits</span>
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={`Use ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Sun /> : <Moon />}
            </button>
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
