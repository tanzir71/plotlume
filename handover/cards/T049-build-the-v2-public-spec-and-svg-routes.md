# T049: Build the v2 public spec and SVG routes

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T049 (build), phase 7 |
| Depends on | C6 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R10 |

**Create:** `apps/api/src/v2-public.ts`, `apps/api/src/v2-public.test.ts`

**Modify:** none

**Read only:** `apps/api/src/app.ts`, `apps/api/vitest.config.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T049`):

1. `pnpm --filter @plotlume/api test src/v2-public.test.ts` -> exit 0, output contains `Tests  4 passed (4)`
2. `pnpm --filter @plotlume/api typecheck` -> exit 0
3. `pnpm exec prettier --check apps/api/src/v2-public.ts apps/api/src/v2-public.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`createV2PublicRoutes(deps)` returns a Hono sub-app with `GET /v2/public/charts/:opaqueId/spec` (upgraded v2 spec) and `GET /v2/public/charts/:opaqueId/svg` (rendered SVG, query `width`, `height`, `theme`, `chrome`), with private headers, 404 and 400 handling.

## Context

Module api-v2 (`apps/api/src/v2-public.ts`). The routes receive the loader, the renderer, the upgrader and the error writer as dependencies, so this card tests them with fakes (the API tests run in the Workers runtime). Seam S003 mounts them in `app.ts` with D1, `renderChart`, `upgradeSpecV1` and the app's `errorResponse`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
export interface RenderOptions {
  /** Pixel width of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_WIDTH. */
  readonly width?: number;
  /** Pixel height of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_HEIGHT. */
  readonly height?: number;
  /** Color mode. Default: `spec.theme.mode`, then 'light'. */
  readonly theme?: ThemeMode;
  /** 'full' draws title, description and source inside the SVG; 'plot' draws only the chart. Default 'full'. */
  readonly chrome?: ChromeMode;
  /** Prefix for element ids inside the SVG, so several charts can share one page. Default 'pl'. */
  readonly idPrefix?: string;
}

/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

/** Signature of `upgradeSpecV1` in `@plotlume/render`. */
export type UpgradeSpecV1 = (spec: ChartSpecV1) => ChartSpecV2;

export class RenderError extends Error {
  readonly code: RenderErrorCode;
  readonly issues: readonly string[];

  constructor(code: RenderErrorCode, message: string, issues: readonly string[] = []) {
    super(message);
    this.name = 'RenderError';
    this.code = code;
    this.issues = issues;
  }
}

export const V2_PUBLIC_SPEC_ROUTE = '/v2/public/charts/:opaqueId/spec';

export const V2_PUBLIC_SVG_ROUTE = '/v2/public/charts/:opaqueId/svg';

export const SVG_CONTENT_TYPE = 'image/svg+xml; charset=utf-8';

export interface V2PublicSpecResponse {
  readonly version: '2';
  readonly spec: ChartSpecV2;
}
```

## Current state

`apps/api/src/v2-public.ts` does not exist yet. `apps/api/src/app.ts` already holds the anchors for seam S003; do not touch it.

## Steps

1. Create `apps/api/src/v2-public.ts` with exactly this content:

```ts
import type { ChartSpecV1 } from '@plotlume/contracts';
import {
  RenderError,
  SVG_CONTENT_TYPE,
  V2_PUBLIC_SPEC_ROUTE,
  V2_PUBLIC_SVG_ROUTE,
  type RenderChart,
  type RenderOptions,
  type UpgradeSpecV1,
  type V2PublicSpecResponse,
} from '@plotlume/contracts/render-api';
import { Hono, type Context } from 'hono';

export interface V2PublicDependencies<E extends object> {
  /** The stored v1 spec of a public chart, or null when the id is unknown or the chart was deleted. */
  loadSpec(env: E, opaqueId: string): Promise<ChartSpecV1 | null>;
  render: RenderChart;
  upgrade: UpgradeSpecV1;
  /** Writes the API's standard error body. */
  fail(
    context: Context,
    status: 400 | 404,
    code: 'VALIDATION_ERROR' | 'NOT_FOUND',
    message: string,
  ): Response;
}

const SIZE = /^\d{1,4}$/;

/** Reads ?width, ?height, ?theme and ?chrome. Returns an error message for malformed values. */
export function parseSvgQuery(query: Record<string, string>): RenderOptions | string {
  const options: {
    width?: number;
    height?: number;
    theme?: 'light' | 'dark';
    chrome?: 'full' | 'plot';
  } = {};
  for (const name of ['width', 'height'] as const) {
    const value = query[name];
    if (value === undefined) continue;
    if (!SIZE.test(value)) return `${name} must be a whole number`;
    options[name] = Number(value);
  }
  const theme = query['theme'];
  if (theme !== undefined) {
    if (theme !== 'light' && theme !== 'dark') return 'theme must be "light" or "dark"';
    options.theme = theme;
  }
  const chrome = query['chrome'];
  if (chrome !== undefined) {
    if (chrome !== 'full' && chrome !== 'plot') return 'chrome must be "full" or "plot"';
    options.chrome = chrome;
  }
  return options;
}

/** GET spec (v2 JSON) and GET svg for public charts. Mounted by app.ts with real dependencies. */
export function createV2PublicRoutes<E extends object>(
  deps: V2PublicDependencies<E>,
): Hono<{ Bindings: E }> {
  const app = new Hono<{ Bindings: E }>();
  const privateHeaders = (context: Context): void => {
    context.header('Cache-Control', 'no-store');
    context.header('X-Robots-Tag', 'noindex');
  };

  app.get(V2_PUBLIC_SPEC_ROUTE, async (context) => {
    privateHeaders(context);
    const stored = await deps.loadSpec(context.env, context.req.param('opaqueId'));
    if (!stored) return deps.fail(context, 404, 'NOT_FOUND', 'Chart not found');
    const body: V2PublicSpecResponse = { version: '2', spec: deps.upgrade(stored) };
    return context.json(body);
  });

  app.get(V2_PUBLIC_SVG_ROUTE, async (context) => {
    privateHeaders(context);
    const options = parseSvgQuery(context.req.query());
    if (typeof options === 'string') return deps.fail(context, 400, 'VALIDATION_ERROR', options);
    const stored = await deps.loadSpec(context.env, context.req.param('opaqueId'));
    if (!stored) return deps.fail(context, 404, 'NOT_FOUND', 'Chart not found');
    try {
      const result = deps.render(deps.upgrade(stored), options);
      context.header('Content-Type', SVG_CONTENT_TYPE);
      context.header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      return context.body(result.svg);
    } catch (error) {
      if (error instanceof RenderError && error.code === 'invalid_options') {
        return deps.fail(context, 400, 'VALIDATION_ERROR', error.message);
      }
      throw error;
    }
  });

  return app;
}
```

2. Create `apps/api/src/v2-public.test.ts` with exactly this content:

```ts
import type { ChartSpecV1 } from '@plotlume/contracts';
import { RenderError, SVG_CONTENT_TYPE, type RenderOptions } from '@plotlume/contracts/render-api';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

import { createV2PublicRoutes, parseSvgQuery } from './v2-public';

const stored: ChartSpecV1 = {
  version: '1',
  type: 'pie',
  title: 'Share',
  description: 'Share by device',
  data: [{ device: 'Mobile', share: 61 }],
  categoryKey: 'device',
  valueKey: 'share',
};
const upgraded = { version: '2', type: 'pie', title: 'Share' } as unknown as ChartSpecV2;

function routes() {
  const renders: RenderOptions[] = [];
  const app = createV2PublicRoutes<{ tag: string }>({
    loadSpec: async (env, opaqueId) => (env.tag === 'test' && opaqueId === 'known' ? stored : null),
    upgrade: () => upgraded,
    render: (spec, options = {}) => {
      if (options.width === 9999)
        throw new RenderError('invalid_options', 'width must be an integer from 120 to 2400');
      renders.push(options);
      return {
        svg: `<svg>${(spec as { title: string }).title}</svg>`,
        width: 640,
        height: 400,
        type: 'pie',
      };
    },
    fail: (context, status, code, message) => context.json({ error: { code, message } }, status),
  });
  const get = (path: string) => app.request(path, undefined, { tag: 'test' });
  return { get, renders };
}

describe('v2 public routes', () => {
  it('returns the upgraded spec with private headers', async () => {
    const response = await routes().get('/v2/public/charts/known/spec');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ version: '2', spec: upgraded });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-robots-tag')).toBe('noindex');
  });

  it('renders svg with options from the query string', async () => {
    const { get, renders } = routes();
    const response = await get('/v2/public/charts/known/svg?theme=dark&width=800&chrome=plot');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe(SVG_CONTENT_TYPE);
    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'none'; style-src 'unsafe-inline'",
    );
    expect(await response.text()).toBe('<svg>Share</svg>');
    expect(renders).toEqual([{ theme: 'dark', width: 800, chrome: 'plot' }]);
  });

  it('answers 404 for unknown charts and 400 for bad options', async () => {
    const { get } = routes();
    expect((await get('/v2/public/charts/missing/spec')).status).toBe(404);
    expect((await get('/v2/public/charts/missing/svg')).status).toBe(404);
    const bad = await get('/v2/public/charts/known/svg?theme=blue');
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'theme must be "light" or "dark"' },
    });
    expect((await get('/v2/public/charts/known/svg?width=9999')).status).toBe(400);
  });

  it('parses query options strictly', () => {
    expect(parseSvgQuery({ height: '300' })).toEqual({ height: 300 });
    expect(parseSvgQuery({ width: '12.5' })).toBe('width must be a whole number');
    expect(parseSvgQuery({ chrome: 'none' })).toBe('chrome must be "full" or "plot"');
  });
});
```

3. Run `pnpm exec prettier --write apps/api/src/v2-public.ts`.

4. Run `pnpm exec prettier --write apps/api/src/v2-public.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the routes are called as in "returns the upgraded spec with private headers" THE SYSTEM SHALL respond exactly as the test asserts. (test: "returns the upgraded spec with private headers")
- WHEN the routes are called as in "renders svg with options from the query string" THE SYSTEM SHALL respond exactly as the test asserts. (test: "renders svg with options from the query string")
- WHEN the routes are called as in "answers 404 for unknown charts and 400 for bad options" THE SYSTEM SHALL respond exactly as the test asserts. (test: "answers 404 for unknown charts and 400 for bad options")
- WHEN the routes are called as in "parses query options strictly" THE SYSTEM SHALL respond exactly as the test asserts. (test: "parses query options strictly")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T049`.
The last line must be `GATE PASS T049`. On `GATE FAIL T049 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not import `@plotlume/render` in `v2-public.ts`; the renderer arrives through `deps`.
- Do not edit `apps/api/src/app.ts`; seam S003 mounts the routes.

## Done when

- `verify.ps1 -Card T049` prints `GATE PASS T049`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T049: Build the v2 public spec and SVG routes
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
