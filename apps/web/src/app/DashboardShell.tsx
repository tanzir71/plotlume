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
            <Link to="/docs">
              Docs <BookOpen />
            </Link>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
