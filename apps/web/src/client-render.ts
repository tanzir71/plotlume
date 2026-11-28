export type ClientRenderMode = 'hydrate' | 'render';

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBasename(pathname: string): string {
  if (!routerBasename) return pathname;
  if (pathname === routerBasename) return '/';
  if (pathname.startsWith(`${routerBasename}/`)) return pathname.slice(routerBasename.length);
  return pathname;
}

function normalizePathname(pathname: string): string {
  const withLeadingSlash = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const normalized = withLeadingSlash.replace(/\/+$/u, '');
  return normalized.length > 0 ? normalized : '/';
}

export function prepareClientRender(
  document: Document,
  root: HTMLElement,
  pathname: string,
): ClientRenderMode {
  const stampedRoute = document.documentElement.getAttribute('data-plotlume-route');
  if (
    stampedRoute !== null &&
    root.hasChildNodes() &&
    normalizePathname(stampedRoute) === normalizePathname(stripBasename(pathname))
  ) {
    return 'hydrate';
  }

  document.head
    .querySelectorAll('title, [data-plotlume-meta]')
    .forEach((element) => element.remove());
  root.replaceChildren();
  return 'render';
}
