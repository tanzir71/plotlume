import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { PRERENDER_ROUTES, PUBLIC_ROUTES, inspectPrerenderedSite } from './prerender';

const REQUIRED_PUBLIC_ROUTES = [
  { path: '/', contentNeedle: 'Charts you can commit' },
  { path: '/ai-chart-api', contentNeedle: 'AI Chart API' },
  { path: '/json-to-chart', contentNeedle: 'JSON to chart' },
  { path: '/csv-to-chart', contentNeedle: 'CSV to chart' },
  { path: '/pricing', contentNeedle: 'Free to render' },
  { path: '/docs', contentNeedle: 'Create clear charts' },
] as const;

const temporaryDirectories: string[] = [];

function temporarySite(): string {
  const directory = mkdtempSync(path.join(tmpdir(), 'plotlume-prerender-'));
  temporaryDirectories.push(directory);
  return directory;
}

function outputFile(root: string, routePath: string): string {
  return routePath === '/'
    ? path.join(root, 'index.html')
    : path.join(root, routePath.slice(1), 'index.html');
}

afterEach(async () => {
  const { rm } = await import('node:fs/promises');
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('prerender inspection', () => {
  it('requires the six canonical public routes', () => {
    expect(PUBLIC_ROUTES.map(({ path, contentNeedle }) => ({ path, contentNeedle }))).toEqual(
      REQUIRED_PUBLIC_ROUTES,
    );
  });

  it('prerenders one page per chart type after the public routes', () => {
    expect(PRERENDER_ROUTES).toHaveLength(PUBLIC_ROUTES.length + 46);
    expect(PRERENDER_ROUTES.slice(0, PUBLIC_ROUTES.length)).toEqual(PUBLIC_ROUTES);
    expect(PRERENDER_ROUTES.find((route) => route.path === '/charts/slope')?.contentNeedle).toBe(
      'Slope chart',
    );
  });

  it('rejects route shells without route content or complete metadata', () => {
    const root = temporarySite();
    for (const route of PRERENDER_ROUTES) {
      const file = outputFile(root, route.path);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(
        file,
        '<!doctype html><html><head><title>Shell</title></head><body><div id="root"></div></body></html>',
      );
    }

    expect(() => inspectPrerenderedSite(root)).toThrow(/non-empty prerendered content/);
  });

  it('accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap', () => {
    const root = temporarySite();
    for (const route of PRERENDER_ROUTES) {
      const title = route.title.replaceAll('&', '&amp;');
      const description = route.description.replaceAll('&', '&amp;');
      const file = outputFile(root, route.path);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(
        file,
        `<!doctype html><html data-plotlume-route="${route.path}"><head><title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="https://plotlume.com${route.path}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:image" content="https://plotlume.com/og/plotlume.svg"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="https://plotlume.com/og/plotlume.svg"><meta name="robots" content="index,follow"><script type="application/ld+json">{"@context":"https://schema.org"}</script></head><body><div id="root"><main><h1>${title}</h1><p>${route.contentNeedle}</p></main></div></body></html>`,
      );
    }
    mkdirSync(path.join(root, 'og'), { recursive: true });
    writeFileSync(path.join(root, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    writeFileSync(
      path.join(root, 'og', 'plotlume.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"/>',
    );
    writeFileSync(
      path.join(root, 'robots.txt'),
      'User-agent: *\nAllow: /\nSitemap: https://plotlume.com/sitemap.xml\n',
    );
    writeFileSync(
      path.join(root, 'sitemap.xml'),
      `<urlset>${PRERENDER_ROUTES.map((route) => `<url><loc>https://plotlume.com${route.path}</loc></url>`).join('')}</urlset>`,
    );

    expect(inspectPrerenderedSite(root)).toEqual({ routes: 52, errors: [] });

    const homepage = outputFile(root, '/');
    const validHomepage = readFileSync(homepage, 'utf8');
    writeFileSync(homepage, validHomepage.replace(' data-plotlume-route="/"', ''));
    expect(() => inspectPrerenderedSite(root)).toThrow(/route stamp/);

    writeFileSync(
      homepage,
      validHomepage.replace(
        '</main>',
        '<template data-msg="Switched to client rendering because renderToString does not support Suspense"></template></main>',
      ),
    );
    expect(() => inspectPrerenderedSite(root)).toThrow(/unfinished Suspense/);
  });
});
