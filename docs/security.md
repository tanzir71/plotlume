# Security boundaries

## Credentials

- Plotlume API keys and provider signing keys are server-side secrets. Never prefix or expose them as `VITE_*` variables.
- The SDK blocks browser construction unless `dangerouslyAllowBrowser: true` is explicitly supplied. This opt-in does not make browser storage safe.
- Worker secrets (`DEEPSEEK_API_KEY` and `LEMON_SIGNING_SECRET`) are injected with `wrangler secret put`; Clerk issuer/JWKS URLs and Lemon variant IDs are non-secret configuration.
- API keys are displayed once and stored as hashes. The browser keeps an explicitly entered live key in session storage only, never local storage.

## Request boundaries

The Worker enforces configured origins, Clerk issuer/authorized-party checks, body limits, dataset limits, rate limits, credit reservation, and strict generated chart validation. Public v1 failures expose only stable lowercase codes and safe messages. Internal uppercase codes remain diagnostic/storage values and are translated at the HTTP boundary.

The public embed endpoint is unlisted rather than authenticated. Treat an embed URL as a share capability. Responses omit account identifiers and use `Cache-Control: no-store` plus `X-Robots-Tag: noindex`.

## Preview isolation

Preview and production use different D1 databases, Clerk applications, allowed origins, Pages projects, and Worker secrets. V1 has no object-storage binding. The Vercel fixture build deletes all ambient `VITE_*` values before setting only fixture mode, an empty API origin, and disabled billing. Its output verifier requires a fixture banner/noindex policy and scans for supplied public canaries.

Do not commit `.dev.vars`, `.env`, Wrangler state, API keys, database exports, or real Cloudflare resource IDs.
