# Plotlume SDK, OpenAPI, and Prerender Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship stable public v1 contracts, a publishable TypeScript SDK, a canonical OpenAPI document, real static prerendering for all public routes, and documented Cloudflare/Vercel release workflows.

**Architecture:** Shared Zod schemas in `@plotlume/contracts` define every public response and the lowercase public error envelope. The Worker translates internal failures at the `/v1` boundary, while the SDK validates both successful and error responses against those schemas. The React app exposes a router-independent render tree for SSR; a build script renders the six public routes into route-specific HTML after Vite builds the client. Deployment configuration remains explicit and non-secret, with Cloudflare as the production target and Vercel constrained to fixture previews.

**Tech Stack:** TypeScript, Zod, Hono, React 19, React Router, Vite SSR, Vitest, Cloudflare Workers/Pages, pnpm.

---

### Task 1: Stabilize public v1 contracts and error translation

**Files:**

- Modify: `packages/contracts/src/api.ts`
- Modify: `packages/contracts/src/errors.ts`
- Modify: `packages/contracts/src/index.ts`
- Create: `packages/contracts/src/api-public.test.ts`
- Modify: `apps/api/src/app.ts`
- Modify: `apps/api/src/app.integration.test.ts`

- [ ] Write failing schema tests for create-chart, get-chart, usage, public-embed, and lowercase public error payloads, including nullable/full themes and strict rejection of legacy uppercase error codes.
- [ ] Run `pnpm --filter @plotlume/contracts test -- api-public.test.ts` and confirm the new imports or assertions fail.
- [ ] Add strict schemas and inferred types. The public envelope must use:

```ts
export const publicApiErrorCodeSchema = z.enum([
  'validation_error',
  'authentication_error',
  'authorization_error',
  'not_found',
  'rate_limited',
  'insufficient_credits',
  'generation_failed',
  'internal_error',
]);

export const publicApiErrorEnvelopeSchema = z
  .object({
    error: z
      .object({
        code: publicApiErrorCodeSchema,
        message: z.string().min(1),
        details: z.unknown().optional(),
      })
      .strict(),
  })
  .strict();
```

- [ ] Preserve internal diagnostic codes as an explicitly internal type, and add one API boundary helper that maps them to stable lowercase public codes and intended HTTP statuses.
- [ ] Add exact integration assertions for representative validation, auth, not-found, rate-limit, credits, generation, and internal failures.
- [ ] Run the focused contract and API suites and confirm they pass.

### Task 2: Build the production `@plotlume/sdk` package

**Files:**

- Modify: `packages/sdk/package.json`
- Modify: `packages/sdk/tsconfig.json`
- Modify: `packages/sdk/src/client.ts`
- Modify: `packages/sdk/src/index.ts`
- Create: `packages/sdk/src/errors.ts`
- Create: `packages/sdk/src/client.test.ts`
- Modify: `packages/sdk/src/index.test.ts`
- Modify: `packages/sdk/type-tests/client-options.test-d.ts`
- Create: `packages/sdk/README.md`
- Create: `packages/sdk/LICENSE`

- [ ] Write failing runtime tests for bearer authentication, all four methods, query encoding, injected fetch, composed abort signals, timeouts, validated successes, validated API errors, malformed JSON, malformed success payloads, non-2xx fallback errors, and the browser secret-key guard/opt-in.
- [ ] Write failing type assertions for `createChart`, `getChart`, `getUsage`, `deleteChart`, `RequestOptions.signal`, and exported response/error types.
- [ ] Run the SDK tests and type tests and confirm failures are caused by the missing implementation.
- [ ] Implement a browser-safe client with this surface:

```ts
const client = new Plotlume({
  apiKey: 'sk_live_...',
  apiBaseUrl: 'https://api.plotlume.com',
  fetch,
  timeoutMs: 10_000,
  dangerouslyAllowBrowser: false,
});

await client.createChart(input, { signal });
await client.getChart(chartId, { signal });
await client.getUsage({ signal });
await client.deleteChart(chartId, { signal });
```

- [ ] Normalize URLs, encode identifiers, validate responses with `@plotlume/contracts`, and throw a typed `PlotlumeError` containing status, stable code, details, and cause where applicable.
- [ ] Mark the package publishable with ESM/type exports, declaration/source maps, `files`, side-effects metadata, repository metadata, engines, keywords, README, and license.
- [ ] Run SDK runtime/type/build checks and inspect the packed file list without publishing.

### Task 3: Commit and validate canonical OpenAPI 3.1

**Files:**

- Create: `openapi/plotlume.openapi.json`
- Create: `openapi/plotlume.openapi.test.ts`
- Modify: `vitest.config.ts`
- Modify: `package.json`

- [ ] Write failing tests that load the committed document and require OpenAPI 3.1, bearer auth, the four canonical paths, stable operation IDs, complete success/error statuses, and examples accepted by shared Zod schemas.
- [ ] Add the canonical document for `POST /v1/charts`, `GET /v1/charts/{id}`, `DELETE /v1/charts/{id}`, and `GET /v1/usage`, with schemas matching the contracts package exactly.
- [ ] Add a `test:openapi` script and run it until the structural and example checks pass.

### Task 4: Add build-time prerendering and complete public SEO

**Files:**

- Modify: `apps/web/index.html`
- Modify: `apps/web/package.json`
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/main.tsx`
- Create: `apps/web/src/AppContent.tsx`
- Create: `apps/web/src/entry-server.tsx`
- Create: `apps/web/src/seo/routes.ts`
- Modify: `apps/web/src/components/Seo.tsx`
- Create: `scripts/prerender.ts`
- Create: `scripts/prerender.test.ts`
- Create: `scripts/test-prerender.ts`
- Create: `apps/web/public/favicon.svg`
- Create: `apps/web/public/og/plotlume.svg`
- Modify: `package.json`

- [ ] Write failing prerender tests requiring route-specific non-empty HTML, canonical links, title/description, OpenGraph/Twitter tags, robots, JSON-LD, favicon/social assets, and sitemap entries for `/`, `/pricing`, `/docs`, `/privacy`, `/terms`, and `/status`.
- [ ] Refactor the app so the browser hydrates a shared route tree and the server entry renders it with a memory/static router for a supplied URL.
- [ ] Add a post-Vite build step that imports the SSR bundle, renders each public route, injects route metadata, writes nested `index.html` files, writes `robots.txt` and `sitemap.xml`, and removes only the exact temporary SSR output directory.
- [ ] Keep `noindex` behavior for authenticated/dynamic surfaces and add relevant `SoftwareApplication`, `WebSite`, and `FAQPage` JSON-LD only to public pages that support those entities.
- [ ] Add `test:prerender` as a real build-and-inspect command, run it, and manually inspect representative generated HTML.

### Task 5: Harden deployment configuration, fixture safety, docs, and CI

**Files:**

- Modify: `apps/api/wrangler.jsonc`
- Create: `apps/web/wrangler.jsonc`
- Modify: `vercel.json`
- Modify: `scripts/build-fixture-preview.ts`
- Modify: `scripts/vercel-fixture-config.test.ts`
- Modify: `package.json`
- Modify: `README.md`
- Create: `docs/architecture.md`
- Create: `docs/security.md`
- Create: `docs/openapi.md`
- Create: `docs/sdk.md`
- Create: `docs/deployment-cloudflare.md`
- Create: `.github/workflows/ci.yml`

- [ ] Extend the Vercel safety test to run a fixture preview and assert no live Clerk publishable key, API origin, billing flag, or secret-bearing configuration is embedded in generated output; require a visible fixture-only banner and fixture-mode metadata.
- [ ] Add explicit non-secret Cloudflare Workers and Pages local/preview/production configuration with placeholder IDs/names, D1/R2 bindings, allowed origins/authorized parties, and documented secret injection commands.
- [ ] Add local D1 migration, preview deployment, production deployment, Pages deployment, and verification scripts without executing external deploys.
- [ ] Document architecture, auth/security boundaries, OpenAPI consumption, SDK usage and browser-key warning, migrations, Cloudflare deployment/rollback, custom domains, health/smoke checks, and Vercel fixture-only constraints.
- [ ] Add CI that installs with the frozen lockfile, runs checks, validates OpenAPI/prerender/fixture safety, and builds without deploying.
- [ ] Run fixture preview validation and confirm the generated site clearly identifies itself as fixture-only.

### Task 6: Verify and deliver one coherent release commit

**Files:**

- Review: all files changed above

- [ ] Run focused tests after every implementation task and resolve all regressions.
- [ ] Run `pnpm check`.
- [ ] Run `pnpm build`.
- [ ] Run `pnpm build:fixture-preview`.
- [ ] Run `pnpm test:openapi` and `pnpm test:prerender` if they are not already included by the aggregate checks.
- [ ] Run `git diff --check`, inspect `git diff --stat`, and verify `git status --short` contains only intended files.
- [ ] Review public error messages, generated HTML, package exports, deployment scripts, and docs for secret leakage or unsupported claims.
- [ ] Commit all Task 5 work as one coherent release commit and report the commit hash and exact verification results to the parent task.
