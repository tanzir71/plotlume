# S003: Mount the v2 public routes in the API app

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S003 (seam), phase 7 |
| Depends on | T049 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S003: api-v2 -> api-app (wire-call): createV2PublicRoutes |
| Requirements | R10 |

**Create:** `apps/api/src/v2-public.integration.test.ts`

**Modify:** `apps/api/src/app.ts`

**Read only:** `apps/api/src/v2-public.ts`, `apps/api/src/repository.ts`, `apps/api/src/app.integration.test.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S003`):

1. `pnpm --filter @plotlume/api test src/v2-public.integration.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/api typecheck` -> exit 0
3. `pnpm exec prettier --check apps/api/src/app.ts apps/api/src/v2-public.integration.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The deployed API answers `/v2/public/charts/:opaqueId/spec` and `/svg` for charts stored in D1, using the app's standard error body and request ids.

## Context

Seam api-v2 → api-app (wire-call). Card T049 built `createV2PublicRoutes`. `@plotlume/render` is already a dependency of `@plotlume/api` (planner manifest) and its `pretest` builds it. The routes are mounted just before `app.notFound`, after all global middleware.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

/** Signature of `upgradeSpecV1` in `@plotlume/render`. */
export type UpgradeSpecV1 = (spec: ChartSpecV1) => ChartSpecV2;
```

```ts
// apps/api/src/app.ts (existing, read only apart from the anchors)
function errorResponse(context: AppContext, status: ContentfulStatusCode, code: ApiErrorCode | InternalApiErrorCode, message: string, details?: Array<{ path: string; message: string }>): Response;
// D1Repository#getPublicChart(opaqueId: string): Promise<StoredChart | null>  (StoredChart.spec is ChartSpecV1)
```

## Touch list

### apps/api/src/app.ts (modify)

Anchor: `// @seam:api-imports`

Insert directly above the anchor:

```ts
import { renderChart, upgradeSpecV1 } from '@plotlume/render';
import { createV2PublicRoutes } from './v2-public';
```

Before:

```ts
import { D1Repository, type Account, type UsageWrite } from './repository';
import { processLemonWebhook, verifyLemonSignature } from './webhook';
// @seam:api-imports
```

After:

```ts
import { D1Repository, type Account, type UsageWrite } from './repository';
import { processLemonWebhook, verifyLemonSignature } from './webhook';
import { renderChart, upgradeSpecV1 } from '@plotlume/render';
import { createV2PublicRoutes } from './v2-public';
// @seam:api-imports
```

### apps/api/src/app.ts (modify)

Anchor: `// @seam:api-routes`

Insert directly above the anchor:

```ts
  app.route(
    '/',
    createV2PublicRoutes<Bindings>({
      loadSpec: async (env, opaqueId) =>
        (await new D1Repository(env.DB, clock).getPublicChart(opaqueId))?.spec ?? null,
      render: renderChart,
      upgrade: upgradeSpecV1,
      fail: (context, status, code, message) =>
        errorResponse(context as AppContext, status, code, message),
    }),
  );
```

Before:

```ts
  });

  // @seam:api-routes
```

After:

```ts
  });

  app.route(
    '/',
    createV2PublicRoutes<Bindings>({
      loadSpec: async (env, opaqueId) =>
        (await new D1Repository(env.DB, clock).getPublicChart(opaqueId))?.spec ?? null,
      render: renderChart,
      upgrade: upgradeSpecV1,
      fail: (context, status, code, message) =>
        errorResponse(context as AppContext, status, code, message),
    }),
  );
  // @seam:api-routes
```

### apps/api/src/v2-public.integration.test.ts (create)

```ts
import { env } from 'cloudflare:workers';
import { SVG_CONTENT_TYPE } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { createApp, type Bindings } from './app';

const plan = JSON.stringify({
  transform: {},
  chart: {
    version: '1',
    type: 'bar',
    title: 'Revenue',
    description: 'Revenue by month',
    xKey: 'month',
    series: [{ key: 'revenue', label: 'Revenue' }],
  },
});
const card = JSON.stringify({
  title: 'Revenue',
  summary: 'Revenue peaked in March.',
  findings: ['March revenue is 30.'],
});

function environment(): Bindings {
  return {
    ...(env as unknown as Bindings),
    ENVIRONMENT: 'local',
    APP_URL: 'https://app.plotlume.test',
    ALLOWED_ORIGINS: 'https://app.plotlume.test',
    DEEPSEEK_API_KEY: 'test',
    CLERK_JWKS_URL: 'https://clerk.test/jwks',
    CLERK_ISSUER: 'https://clerk.test',
    CLERK_AUTHORIZED_PARTIES: 'https://app.plotlume.test',
    LEMON_SIGNING_SECRET: 'secret',
    LEMON_VARIANT_1000: 'v1',
    LEMON_VARIANT_4000: 'v4',
    LEMON_VARIANT_12000: 'v12',
  };
}

async function createPublicChart(): Promise<{
  app: ReturnType<typeof createApp>;
  opaqueId: string;
}> {
  let call = 0;
  const app = createApp({
    sessionVerifier: {
      async verify(token) {
        return { sub: token.slice('session:'.length) };
      },
    },
    generationClient: {
      async complete() {
        const content = call++ % 2 === 0 ? plan : card;
        return { content, inputTokens: 100, outputTokens: 50 };
      },
    },
  });
  const session = { Authorization: 'Bearer session:v2-owner' };
  expect(
    (await app.request('/internal/bootstrap', { method: 'POST', headers: session }, environment()))
      .status,
  ).toBe(200);
  const keyResponse = await app.request(
    '/internal/api-keys',
    {
      method: 'POST',
      headers: { ...session, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'V2' }),
    },
    environment(),
  );
  const { key } = (await keyResponse.json()) as { key: string };
  const created = await app.request(
    '/v1/charts',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Plot monthly revenue',
        mode: 'flash',
        data: {
          format: 'json',
          rows: [
            { month: 'Jan', revenue: 10 },
            { month: 'Mar', revenue: 30 },
          ],
        },
      }),
    },
    environment(),
  );
  expect(created.status).toBe(201);
  const { embed_url } = (await created.json()) as { embed_url: string };
  return { app, opaqueId: embed_url.split('/').at(-1)! };
}

describe('v2 public routes in the app', () => {
  it('serves a stored v1 chart as a v2 spec and as svg', async () => {
    const { app, opaqueId } = await createPublicChart();
    const spec = await app.request(`/v2/public/charts/${opaqueId}/spec`, undefined, environment());
    expect(spec.status).toBe(200);
    expect(spec.headers.get('cache-control')).toBe('no-store');
    const body = (await spec.json()) as {
      version: string;
      spec: { type: string; encoding: unknown };
    };
    expect(body.version).toBe('2');
    expect(body.spec.type).toBe('column');
    expect(body.spec.encoding).toEqual({ category: 'month', value: 'revenue' });

    const svg = await app.request(
      `/v2/public/charts/${opaqueId}/svg?theme=dark&width=480`,
      undefined,
      environment(),
    );
    expect(svg.status).toBe(200);
    expect(svg.headers.get('content-type')).toBe(SVG_CONTENT_TYPE);
    const text = await svg.text();
    expect(text.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="480"')).toBe(true);
    expect(text.match(/data-pl-mark="bar"/g)).toHaveLength(2);
  });

  it('uses the standard error body for unknown charts and bad options', async () => {
    const { app, opaqueId } = await createPublicChart();
    const missing = await app.request('/v2/public/charts/nope/svg', undefined, environment());
    expect(missing.status).toBe(404);
    const missingBody = (await missing.json()) as { error: { code: string; requestId: string } };
    expect(missingBody.error.code).toBe('not_found');
    expect(missingBody.error.requestId).toBe(missing.headers.get('x-request-id'));
    const bad = await app.request(
      `/v2/public/charts/${opaqueId}/svg?width=50`,
      undefined,
      environment(),
    );
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { error: { code: string } }).error.code).toBe('validation_error');
  });
});
```

## Steps

1. Open `apps/api/src/app.ts`. Insert the code from the touch list directly above `// @seam:api-imports`. Keep the anchor line.
2. Open `apps/api/src/app.ts`. Insert the code from the touch list directly above `// @seam:api-routes`. Keep the anchor line.
3. Create `apps/api/src/v2-public.integration.test.ts` exactly as given in the touch list.
4. Run `pnpm exec prettier --write apps/api/src/app.ts`.
5. Run `pnpm exec prettier --write apps/api/src/v2-public.integration.test.ts`.
6. Run the gate (see Verify).

## Acceptance criteria

- WHEN a stored chart is requested THE SYSTEM SHALL return its v2 spec and its SVG. (test: "serves a stored v1 chart as a v2 spec and as svg")
- WHEN the chart is unknown or the options are bad THE SYSTEM SHALL return the standard error body with 404 or 400. (test: "uses the standard error body for unknown charts and bad options")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S003`.
The last line must be `GATE PASS S003`. If it prints `GATE FAIL S003 scope`, you changed a file
or line outside the touch list: undo that change.

## Do NOT

- Do not change any line other than the insertions in the touch list.
- Do not move, rename or delete any `@seam:` anchor line.
- Do not edit the producer's or the consumer's module code beyond the touch list.
- Do not edit contract files, package manifests or lockfiles.

## Done when

- `verify.ps1 -Card S003` prints `GATE PASS S003`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S003: Mount the v2 public routes in the API app
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
