# Plotlume Release Blocker Corrections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Correct the public prerender scope, registry package graph, SDK ergonomics/input validation, OpenAPI exactness, operational documentation, deterministic CPU gate, Pages environment matrix, and unused R2 configuration before release.

**Architecture:** The required landing-route list is asserted independently by tests and drives static output. Both workspace packages become independently publishable and are verified by packing and installing tarballs into a temporary offline consumer. AJV 2020 checks each strict chart branch and option schema against positive and negative examples. A measured 256 KiB/2,000-row miss triggered the mandated 128 KiB/1,000-row fallback, and the benchmark now gates those exported runtime limits directly.

**Tech Stack:** TypeScript, Zod, Vitest, JSON Schema/OpenAPI 3.1, React/Vite SSR, pnpm pack/install, Node performance hooks, Cloudflare Workers/Pages.

---

### Task 1: Correct the six prerendered public routes

**Files:**

- Modify: `scripts/prerender.test.ts`
- Modify: `apps/web/src/seo/routes.ts`
- Modify: `README.md`
- Modify: `docs/deployment-cloudflare.md`

- [ ] Change the test-owned literal expected list to `/`, `/ai-chart-api`, `/json-to-chart`, `/csv-to-chart`, `/pricing`, `/docs` without deriving it from `PUBLIC_ROUTES`.
- [ ] Add assertions that each generated route includes its unique page heading/body copy, title, description, and exact canonical URL.
- [ ] Run `pnpm exec vitest run --config scripts/vitest.config.ts scripts/prerender.test.ts` and confirm it fails because the manifest contains privacy/terms/status.
- [ ] Replace only the prerender/SEO manifest entries with the three existing focused landing pages while retaining privacy/terms/status as SPA routes.
- [ ] Update README and deployment route lists, run the focused test, then run `pnpm test:prerender` and inspect the six generated file paths.

### Task 2: Make contracts and SDK registry-installable

**Files:**

- Modify: `packages/contracts/package.json`
- Create: `packages/contracts/README.md`
- Create: `packages/contracts/LICENSE`
- Modify: `packages/sdk/package.json`
- Modify: `packages/sdk/src/client.ts`
- Modify: `packages/sdk/src/client.test.ts`
- Modify: `packages/sdk/type-tests/client.test-d.ts`
- Create: `scripts/package-consumer-smoke.test.ts`
- Create: `scripts/package-consumer-smoke.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

- [ ] Write failing SDK tests for `client.charts.create/get/delete`, `client.usage.get`, and rejection of an invalid create input before injected fetch runs.
- [ ] Write a failing package smoke test that requires both packages to be public version `0.1.0`, SDK dependency `workspace:^`, repository metadata, exact file allowlists, and a temporary packed consumer that imports and executes the client offline.
- [ ] Run SDK and tooling tests and record the expected missing namespace/private-package failures.
- [ ] Publish-enable contracts with exact dist file allowlists, README/LICENSE, MIT/repository/homepage/keywords/engines/side-effects metadata, and version `0.1.0`.
- [ ] Change SDK to `@plotlume/contracts: workspace:^`, add repository metadata, validate create input using `createChartRequestSchema`, and expose namespace objects as bound arrow functions while preserving top-level methods.
- [ ] Implement `package-consumer-smoke.ts`: build both packages, pack tarballs to an exact temporary directory, assert tarball listings/dependency rewrite, install both tarballs with `pnpm install --offline`, import the SDK from the consumer, execute `usage.get` with injected fetch, and remove the exact temporary directory.
- [ ] Run `pnpm test:package-consumer` and SDK tests/typecheck until green.

### Task 3: Make OpenAPI chart schemas strict and drift-tested

**Files:**

- Modify: `openapi/plotlume.openapi.json`
- Modify: `openapi/plotlume.openapi.test.ts`

- [ ] Extend tests with a small local JSON Schema 2020-12 evaluator for the OpenAPI features used by Plotlume (`$ref`, `oneOf`, `const`, `type`, required/properties/additionalProperties, arrays, strings, numbers, enums, patterns, bounds).
- [ ] Add one valid example for every chart type and negative cases for line keys, stacked `stackId`, unknown properties, unsafe colors, axis/legend/format drift, row/series bounds, and per-type keys.
- [ ] Run `pnpm test:openapi` and confirm the generic ChartSpec accepts invalid cases.
- [ ] Replace `ChartSpec` with nine `oneOf` branches using strict per-type component schemas; add strict scalar rows, series/stacked series, axis side/options, legend, value/date/format, and safe CSS color schemas matching runtime structural constraints.
- [ ] Add schema descriptions for semantic cross-field checks JSON Schema cannot fully express: referenced columns, numeric series/value keys, valid Intl locales, currency coupling, fraction ordering, and runtime CSS color parsing.
- [ ] Run OpenAPI tests until every positive and negative drift case passes.

### Task 4: Add billing, privacy, and performance runbooks plus CPU gate

**Files:**

- Create: `docs/billing-operations.md`
- Create: `docs/privacy.md`
- Create: `docs/performance.md`
- Modify: `docs/security.md`
- Modify: `docs/architecture.md`
- Modify: `apps/web/src/pages/InformationPage.tsx`
- Create: `scripts/worker-cpu-benchmark.test.ts`
- Create: `scripts/worker-cpu-benchmark.ts`
- Modify: `package.json`
- Modify: `.github/workflows/ci.yml`

- [ ] Write failing documentation assertions for the exact raw-data non-retention statement, billing lifecycle/formulas/refund recovery, all documented limits/rates/timeouts, and the 8 ms p95 plus 128 KiB/1,000-row fallback policy.
- [ ] Write a failing benchmark test for deterministic fixture generation, percentile calculation, selected profile, and threshold enforcement without embedding invented results.
- [ ] Implement a benchmark with warmup and measured normalization samples; preserve the failing 256 KiB/2,000-row decision evidence, gate the exported 128 KiB/1,000-row fallback, exit nonzero above 8 ms, and print machine-readable p95/profile output.
- [ ] Run `pnpm test:worker-cpu`, capture its real output, and record that current local measurement with date/runtime/platform in `docs/performance.md`.
- [ ] Document: raw successful-request prompts/rows are not stored or logged; transformed chart data/spec/card/theme remain until deletion; 10-minute reservation expiry; weighted input + 2× output; 8,192-token blocks; flash/pro multipliers; up-to-three-call reservation/repair charging; 50 trial and 1k/4k/12k packs; HMAC/idempotency/refunds/chargebacks/negative-balance block/recovery audit; 128 KiB/1,000/50/1,000 limits; 5/30 per-minute rates; 45s/120s model timeouts.
- [ ] Add the deterministic benchmark to CI and run its test plus docs assertions.

### Task 5: Correct Pages environment matrix and remove R2

**Files:**

- Modify: `apps/api/src/app.ts`
- Modify: `apps/api/wrangler.jsonc`
- Create: `apps/web/pages-environments.json`
- Modify: `docs/architecture.md`
- Modify: `docs/security.md`
- Modify: `docs/deployment-cloudflare.md`
- Create: `scripts/release-operations.test.ts`

- [ ] Write a failing deployment-config test that rejects any `r2_buckets`/`R2Bucket`/`CHART_ASSETS`, requires local/preview/production Pages project names and exact build-variable matrix, and scans configs/docs for secret-like Pages values.
- [ ] Remove the R2 binding and all R2 configuration/documentation references; state that v1 stores transformed chart/card/spec/theme in D1 only.
- [ ] Add an explicit local/preview/production Pages matrix with `plotlume-web-local`, `plotlume-web-preview`, and `plotlume-web-production`; document build commands and all non-secret/public build variables, with Clerk secret/provider secrets excluded.
- [ ] Run deployment config tests and Wrangler non-deploy validation/help/dry-run commands supported by the pinned CLI.

### Task 6: Verify and commit the blocker correction

**Files:**

- Review: all files above

- [ ] Run focused RED/GREEN suites after each task and retain their command evidence.
- [ ] Run `pnpm check`, `pnpm build`, `pnpm build:fixture-preview`, `pnpm test:openapi`, `pnpm test:prerender`, `pnpm test:package-consumer`, and `pnpm test:worker-cpu`.
- [ ] Run SDK/contracts pack dry runs and confirm only intended artifacts plus rewritten `^0.1.0` registry dependency.
- [ ] Run available Wrangler config validation/dry-run without credentials or deployment.
- [ ] Run `git diff --check`, secret scan, staged diff review, and confirm only intended files.
- [ ] Commit as one separate corrective commit and report the hash, RED/GREEN evidence, measured CPU p95/profile, and that no deployment/secrets were executed.
