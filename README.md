# Plotlume

Plotlume turns JSON or CSV into a validated chart specification, grounded insight card, and hosted embed. This pnpm workspace contains the React/Vite website, Hono Cloudflare Worker API, shared Zod contracts, and the publishable TypeScript SDK.

## Start locally

Requirements: Node 24.18+, pnpm 10.33.2, and a Cloudflare account only when using remote resources.

```sh
pnpm install --frozen-lockfile
Copy-Item apps/api/.dev.vars.example apps/api/.dev.vars
pnpm d1:migrate:local
pnpm dev
```

`apps/api/.dev.vars` is ignored. Replace its local placeholders before exercising authentication, generation, or billing webhooks.

## Verification

```sh
pnpm check
pnpm build
pnpm test:openapi
pnpm test:prerender
pnpm build:fixture-preview
```

The production web build prerenders `/`, `/ai-chart-api`, `/json-to-chart`, `/csv-to-chart`, `/pricing`, and `/docs`. Vercel is intentionally fixture-only: its build strips every ambient `VITE_*` value, disables live API/auth/billing integration, displays a fixture banner, emits `noindex`, and scans output for leaked canary values.

## Workspace map

- `apps/web` — React 19, Vite, SSR/prerender entry, and Cloudflare Pages config
- `apps/api` — Hono Worker, D1 migrations, and environment config
- `packages/contracts` — shared strict Zod request/response/error contracts
- `packages/sdk` — publishable `@plotlume/sdk` client
- `openapi/plotlume.openapi.json` — canonical OpenAPI 3.1 contract
- `docs` — architecture, security, SDK, OpenAPI, and deployment runbooks

Read [architecture](docs/architecture.md), [security](docs/security.md), [SDK usage](docs/sdk.md), [OpenAPI](docs/openapi.md), and [Cloudflare deployment](docs/deployment-cloudflare.md) before releasing.
