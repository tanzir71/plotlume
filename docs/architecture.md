# Architecture

Plotlume has four contract-aligned layers:

1. `@plotlume/contracts` owns strict Zod schemas for inputs, chart specs, public responses, and the lowercase v1 error envelope.
2. The Hono Worker authenticates bearer keys, normalizes datasets, reserves credits in D1, calls the generation provider, validates generated output, and atomically completes or releases the reservation.
3. `@plotlume/sdk` calls the four public v1 operations and validates every JSON response with the shared schemas.
4. The React app renders public marketing/docs routes and private account/embed surfaces. Vite produces a client bundle and SSR bundle; `scripts/prerender.ts` writes six static route documents, sitemap, and robots policy, then removes the temporary SSR bundle.

D1 is the only application data store in v1. It is the source of truth for accounts, API-key hashes, credit reservations/ledger, usage, orders, and transformed chart/spec/card/theme records. No object-storage binding is provisioned. Public embed lookup uses an opaque identifier and returns only chart, card, and theme fields with `no-store`/`noindex` safeguards; deletion scrubs chart content while retaining a tombstone for relational audit integrity.

Cloudflare Workers serves the API and Cloudflare Pages serves the prerendered web output. Vercel is not a production target; it builds a disconnected fixture demonstration only.
