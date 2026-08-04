# Plotlume

Plotlume is an AI chart API. This repository is a pnpm workspace containing the React/Vite
web app, the Hono Cloudflare Worker API, shared contracts, and the TypeScript SDK.

## Workspace

- `apps/web` — React 19 and Vite web client
- `apps/api` — Cloudflare Worker API using Hono
- `packages/contracts` — shared Zod contracts with explicit package exports
- `packages/sdk` — framework-neutral TypeScript SDK
- `docs/concepts` — tracked visual references for later UI work

Install with `pnpm install`, then use `pnpm dev`, `pnpm build`, `pnpm test`, or
`pnpm typecheck`.

Vercel is configured only as a fixture preview. It builds with `VITE_PREVIEW_MODE=fixture`,
which disables live API and billing access. Worker D1 IDs in `apps/api/wrangler.jsonc` are
placeholders and must be supplied through deployment configuration before deployment.
