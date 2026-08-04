# Cloudflare deployment runbook

## Provision once

Create separate local/preview/production D1 databases matching the explicit names in `apps/api/wrangler.jsonc`, then replace every `replace-with-...` D1 ID and non-secret Clerk/Lemon placeholder. V1 uses D1 only and has no object-storage binding. Create the `plotlume-web-local`, `plotlume-web-preview`, and `plotlume-web-production` Pages projects named in `apps/web/pages-environments.json`. Never reuse preview resources in production.

Inject secrets interactively for each hosted Worker environment:

```sh
pnpm --dir apps/api exec wrangler secret put DEEPSEEK_API_KEY --env preview
pnpm --dir apps/api exec wrangler secret put LEMON_SIGNING_SECRET --env preview
pnpm --dir apps/api exec wrangler secret put DEEPSEEK_API_KEY --env production
pnpm --dir apps/api exec wrangler secret put LEMON_SIGNING_SECRET --env production
```

`apps/web/pages-environments.json` is the reviewed Pages build matrix. Replace its checkout and Clerk placeholders when configuring an environment, then export the exact same seven `VITE_*` values in the trusted operator shell that runs the release command. Cloudflare Pages project variables are not injected into a Direct Upload because Direct Upload receives an already-built artifact. `pnpm deploy:web:preview` and `pnpm deploy:web:production` therefore reject missing, placeholder, mixed-environment, non-HTTPS, or matrix-mismatched values, build a fresh artifact with the validated variables, verify that the public configuration is present in that artifact, and only then invoke Wrangler. A Clerk publishable key and checkout URL are public by design. Provider keys, Clerk private keys, webhook signing values, and all other secrets are never `VITE_*` values.

| Environment | Pages project             | Branch    | API origin                         | Billing  |
| ----------- | ------------------------- | --------- | ---------------------------------- | -------- |
| local       | `plotlume-web-local`      | `local`   | `http://127.0.0.1:8787`            | disabled |
| preview     | `plotlume-web-preview`    | `preview` | `https://api-preview.plotlume.com` | enabled  |
| production  | `plotlume-web-production` | `main`    | `https://api.plotlume.com`         | enabled  |

## Local validation

Apply the local D1 migration, add Worker secrets to an uncommitted `apps/api/.dev.vars`, and run `pnpm dev`. For a Pages-runtime smoke test, export the intended preview or production matrix values in the current shell, run `pnpm build:web:preview` or `pnpm build:web:production`, and serve `apps/web/dist` with Wrangler against the matching project. Never copy `.dev.vars` into the web project or a Pages variable.

## Preview release

```sh
pnpm check
pnpm d1:migrate:preview
pnpm deploy:api:preview
pnpm deploy:web:preview
```

Verify `GET https://api-preview.plotlume.com/health`, load every prerendered route, then exercise authenticated create/get/delete/usage with a preview account and a minimal non-sensitive dataset.

## Production release

Back up D1, review migrations for backward compatibility, and confirm preview smoke checks first.

```sh
pnpm check
pnpm d1:migrate:production
pnpm deploy:api:production
pnpm deploy:web:production
```

Map `api.plotlume.com` to the production Worker and `plotlume.com`/`www.plotlume.com` to the production Pages project. Update `APP_URL`, `ALLOWED_ORIGINS`, and `CLERK_AUTHORIZED_PARTIES` together when custom domains change.

Smoke-check `/health`; the prerendered `/`, `/ai-chart-api`, `/json-to-chart`, `/csv-to-chart`, `/pricing`, and `/docs` routes; canonical/robots/sitemap output; Clerk sign-in; one chart lifecycle; credit accounting; and a hosted embed. Do not run deploy commands from CI; they require explicit operator credentials and review.

## Rollback

Use `wrangler rollback --env production` for the Worker. In Pages, promote the prior known-good deployment or redeploy its immutable build artifact. Database migrations need a forward corrective migration unless the migration includes a separately reviewed safe rollback; never delete production D1 data to roll back application code.
