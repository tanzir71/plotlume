# Cloudflare deployment runbook

## Provision once

Create separate local/preview/production D1 databases and R2 buckets matching the explicit names in `apps/api/wrangler.jsonc`, then replace every `replace-with-...` D1 ID and non-secret Clerk/Lemon placeholder. Create `plotlume-web-preview` and `plotlume-web-production` Pages projects. Never reuse preview resources in production.

Inject secrets interactively for each hosted Worker environment:

```sh
pnpm --dir apps/api exec wrangler secret put DEEPSEEK_API_KEY --env preview
pnpm --dir apps/api exec wrangler secret put LEMON_SIGNING_SECRET --env preview
pnpm --dir apps/api exec wrangler secret put DEEPSEEK_API_KEY --env production
pnpm --dir apps/api exec wrangler secret put LEMON_SIGNING_SECRET --env production
```

Set build-time web values in the trusted Cloudflare build environment: `VITE_PREVIEW_MODE=live`, the matching `VITE_API_BASE_URL`, Clerk publishable key, billing flag, and checkout URLs. A Clerk publishable key is public by design; secret keys are never `VITE_*` values.

## Preview release

```sh
pnpm check
pnpm build
pnpm d1:migrate:preview
pnpm deploy:api:preview
pnpm deploy:web:preview
```

Verify `GET https://api-preview.plotlume.com/health`, load every prerendered route, then exercise authenticated create/get/delete/usage with a preview account and a minimal non-sensitive dataset.

## Production release

Back up D1, review migrations for backward compatibility, and confirm preview smoke checks first.

```sh
pnpm check
pnpm build
pnpm d1:migrate:production
pnpm deploy:api:production
pnpm deploy:web:production
```

Map `api.plotlume.com` to the production Worker and `plotlume.com`/`www.plotlume.com` to the production Pages project. Update `APP_URL`, `ALLOWED_ORIGINS`, and `CLERK_AUTHORIZED_PARTIES` together when custom domains change.

Smoke-check `/health`, all six public routes, canonical/robots/sitemap output, Clerk sign-in, one chart lifecycle, credit accounting, and a hosted embed. Do not run deploy commands from CI; they require explicit operator credentials and review.

## Rollback

Use `wrangler rollback --env production` for the Worker. In Pages, promote the prior known-good deployment or redeploy its immutable build artifact. Database migrations need a forward corrective migration unless the migration includes a separately reviewed safe rollback; never delete production D1/R2 data to roll back application code.
