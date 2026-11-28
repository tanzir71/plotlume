import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { PRERENDER_ROUTES, PUBLIC_ROUTES } from '../apps/web/src/seo/routes.ts';

export { PRERENDER_ROUTES, PUBLIC_ROUTES };

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const webRoot = path.join(workspaceRoot, 'apps', 'web');
const defaultOutputRoot = path.join(webRoot, 'dist');
const serverOutputRoot = path.join(webRoot, 'dist-ssr');
const origin = 'https://plotlume.com';

function outputFile(root: string, routePath: string): string {
  return routePath === '/'
    ? path.join(root, 'index.html')
    : path.join(root, routePath.slice(1), 'index.html');
}

function escapedHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function inspectPrerenderedSite(root = defaultOutputRoot): {
  routes: number;
  errors: string[];
} {
  const errors: string[] = [];
  for (const route of PRERENDER_ROUTES) {
    const file = outputFile(root, route.path);
    if (!existsSync(file)) {
      errors.push(`${route.path}: missing HTML output`);
      continue;
    }
    const html = readFileSync(file, 'utf8');
    if (html.includes('data-msg="Switched to client rendering')) {
      errors.push(`${route.path}: unfinished Suspense boundary in prerendered HTML`);
    }
    const rootMatch = html.match(/<div id="root">([\s\S]+)<\/div>/);
    if (!rootMatch?.[1]?.includes('<main')) {
      errors.push(`${route.path}: expected non-empty prerendered content`);
    }
    if (!rootMatch?.[1]?.includes(escapedHtml(route.contentNeedle))) {
      errors.push(`${route.path}: missing route-specific content ${route.contentNeedle}`);
    }
    const routeStamp = `data-plotlume-route="${escapedHtml(route.path)}"`;
    if (!html.includes(routeStamp)) errors.push(`${route.path}: missing route stamp ${routeStamp}`);
    const checks = [
      `<title>${escapedHtml(route.title)}</title>`,
      `name="description" content="${escapedHtml(route.description)}"`,
      `rel="canonical" href="${origin}${route.path}"`,
      `property="og:title" content="${escapedHtml(route.title)}"`,
      `property="og:description" content="${escapedHtml(route.description)}"`,
      `property="og:image" content="${origin}/og/plotlume.svg"`,
      'name="twitter:card" content="summary_large_image"',
      `name="twitter:title" content="${escapedHtml(route.title)}"`,
      `name="twitter:description" content="${escapedHtml(route.description)}"`,
      `name="twitter:image" content="${origin}/og/plotlume.svg"`,
      'name="robots" content="',
      'type="application/ld+json"',
    ];
    for (const expected of checks) {
      if (!html.includes(expected)) errors.push(`${route.path}: missing ${expected}`);
    }
  }

  for (const asset of [
    'favicon.svg',
    path.join('og', 'plotlume.svg'),
    'robots.txt',
    'sitemap.xml',
  ]) {
    if (!existsSync(path.join(root, asset))) errors.push(`missing ${asset}`);
  }
  if (existsSync(path.join(root, 'sitemap.xml'))) {
    const sitemap = readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    for (const route of PRERENDER_ROUTES) {
      if (!sitemap.includes(`<loc>${origin}${route.path}</loc>`)) {
        errors.push(`sitemap missing ${route.path}`);
      }
    }
  }
  if (errors.length > 0) throw new Error(`Prerender validation failed:\n${errors.join('\n')}`);
  return { routes: PRERENDER_ROUTES.length, errors };
}

export async function prerenderSite(outputRoot = defaultOutputRoot): Promise<void> {
  const template = readFileSync(path.join(outputRoot, 'index.html'), 'utf8');
  const serverEntry = path.join(serverOutputRoot, 'entry-server.js');
  const serverModule = (await import(pathToFileURL(serverEntry).href)) as {
    render(path: string): Promise<string>;
  };
  const fixtureMode = process.env['VITE_PREVIEW_MODE'] === 'fixture';

  for (const route of PRERENDER_ROUTES) {
    const rendered = await serverModule.render(route.path);
    const appStart = rendered.indexOf('<div class="app-root"');
    if (appStart < 0) throw new Error(`Server render for ${route.path} did not contain AppContent`);
    let head = rendered.slice(0, appStart);
    const appHtml = rendered.slice(appStart);
    if (fixtureMode) {
      head = head.replace('content="index,follow"', 'content="noindex,nofollow"');
      head += '<meta name="plotlume-preview" content="fixture-only" />';
    }
    const html = template
      .replace(
        '<html lang="en">',
        `<html lang="en" data-plotlume-prerender="${fixtureMode ? 'fixture' : 'live'}" data-plotlume-route="${escapedHtml(route.path)}">`,
      )
      .replace('<!--plotlume-head-->', head)
      .replace('<!--plotlume-app-->', appHtml);
    const file = outputFile(outputRoot, route.path);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, html);
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PRERENDER_ROUTES.map((route) => `  <url><loc>${origin}${route.path}</loc></url>`).join('\n')}\n</urlset>\n`;
  writeFileSync(path.join(outputRoot, 'sitemap.xml'), sitemap);
  writeFileSync(
    path.join(outputRoot, 'robots.txt'),
    fixtureMode
      ? `User-agent: *\nDisallow: /\n`
      : `User-agent: *\nAllow: /\nDisallow: /app/\nDisallow: /e/\nSitemap: ${origin}/sitemap.xml\n`,
  );
  inspectPrerenderedSite(outputRoot);

  const resolvedServerOutput = path.resolve(serverOutputRoot);
  if (path.dirname(resolvedServerOutput) !== path.resolve(webRoot)) {
    throw new Error('Refusing to remove an SSR output directory outside the web workspace');
  }
  rmSync(resolvedServerOutput, { recursive: true, force: true });
}

const invokedPath = process.argv[1];
if (invokedPath && pathToFileURL(path.resolve(invokedPath)).href === import.meta.url) {
  await prerenderSite();
}
