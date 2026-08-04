import { BarChart3, BookOpen, CreditCard, KeyRound, Menu, PlaySquare, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { useAuthRuntime } from '../auth/AuthRuntime';
import { Wordmark } from '../components/Brand';
import type { RuntimeConfig } from '../config/runtime';
import { ThemeControl, useTheme } from '../theme/ThemeProvider';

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
            {auth.status === 'fixture' ? <span>48 credits</span> : null}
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
