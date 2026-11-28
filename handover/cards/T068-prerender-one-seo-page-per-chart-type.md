# T068: Prerender one SEO page per chart type

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T068 (build), phase 10 |
| Depends on | T067 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R15 |

**Create:** none

**Modify:** `apps/web/src/seo/routes.ts`, `scripts/prerender.ts`, `scripts/prerender.test.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T068`):

1. `pnpm exec vitest run --config scripts/vitest.config.ts scripts/prerender.test.ts` -> exit 0, output contains `Tests  4 passed (4)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec tsc --noEmit -p tsconfig.tools.json` -> exit 0
4. `pnpm exec prettier --check apps/web/src/seo/routes.ts scripts/prerender.ts scripts/prerender.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The build prerenders `/charts/<type>` for all 46 types with its own title, description, breadcrumb data and content needle, after the six public routes, and lists them in the sitemap.

## Context

Module web-seo. `PUBLIC_ROUTES` stays the six canonical routes. The new `CHART_TYPE_ROUTES` and `PRERENDER_ROUTES` drive `scripts/prerender.ts`; `publicRouteSeo` also finds chart type routes. The page itself comes in T069 and its route in S006.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;

export const CHART_FAMILY_LABELS: Readonly<Record<ChartFamily, string>>;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];
```

## Current state

- `apps/web/src/seo/routes.ts` exists; the steps below change it exactly as shown.
- `scripts/prerender.ts` exists; the steps below change it exactly as shown.
- `scripts/prerender.test.ts` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. In `apps/web/src/seo/routes.ts`, replace this block (it occurs exactly once):

```ts
export interface PublicRouteSeo extends RouteSeo {
```

   with this block:

```ts
import { CHART_CATALOG, CHART_FAMILY_LABELS, CHART_TYPES_V2 } from '@plotlume/contracts/chart-catalog';

export interface PublicRouteSeo extends RouteSeo {
```

2. In `apps/web/src/seo/routes.ts`, replace this block (it occurs exactly once):

```ts
const SPA_ONLY_ROUTES
```

   with this block:

```ts
/** One prerendered page per chart type at /charts/:type. */
export const CHART_TYPE_ROUTES: readonly PublicRouteSeo[] = CHART_TYPES_V2.map((type) => {
  const info = CHART_CATALOG[type];
  return {
    path: `/charts/${type}`,
    title: `${info.label} chart — Plotlume`,
    description: `${info.useWhen}. Make a ${info.label.toLowerCase()} chart from your data, then publish it as SVG, HTML or a web component.`,
    contentNeedle: `${info.label} chart`,
    structuredData: [
      softwareApplication,
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Chart types',
            item: 'https://plotlume.com/gallery',
          },
          { '@type': 'ListItem', position: 2, name: CHART_FAMILY_LABELS[info.family] },
          { '@type': 'ListItem', position: 3, name: `${info.label} chart` },
        ],
      },
    ],
  };
});

/** Every route the build prerenders: the public pages plus one page per chart type. */
export const PRERENDER_ROUTES: readonly PublicRouteSeo[] = [...PUBLIC_ROUTES, ...CHART_TYPE_ROUTES];

const SPA_ONLY_ROUTES
```

3. In `apps/web/src/seo/routes.ts`, replace this block (it occurs exactly once):

```ts
  const route = [...PUBLIC_ROUTES, ...SPA_ONLY_ROUTES]
```

   with this block:

```ts
  const route = [...PUBLIC_ROUTES, ...CHART_TYPE_ROUTES, ...SPA_ONLY_ROUTES]
```

4. Replace the whole content of `scripts/prerender.ts` with exactly this content:

```ts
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
```

5. Replace the whole content of `scripts/prerender.test.ts` with exactly this content:

```ts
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
```

6. Run `pnpm exec prettier --write apps/web/src/seo/routes.ts scripts/prerender.ts scripts/prerender.test.ts`.

## Acceptance criteria

- WHEN the behaviour in "requires the six canonical public routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "requires the six canonical public routes")
- WHEN the behaviour in "prerenders one page per chart type after the public routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "prerenders one page per chart type after the public routes")
- WHEN the behaviour in "rejects route shells without route content or complete metadata" is exercised THE SYSTEM SHALL do what that test asserts. (test: "rejects route shells without route content or complete metadata")
- WHEN the behaviour in "accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap" is exercised THE SYSTEM SHALL do what that test asserts. (test: "accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T068`.
The last line must be `GATE PASS T068`. On `GATE FAIL T068 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not change the six `PUBLIC_ROUTES` entries.

## Done when

- `verify.ps1 -Card T068` prints `GATE PASS T068`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T068: Prerender one SEO page per chart type
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
