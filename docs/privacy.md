# Data handling and retention

Plotlume sends the submitted prompt and normalized input rows to the configured generation provider to fulfill a chart request. Do not submit secrets, regulated personal data, or data you are not authorized to process.

Successful-request prompts and raw input rows are processed in memory and are not stored in D1 or written to application logs. The same application rule applies to failed requests. Operational records contain request IDs, aggregate token/credit usage, duration, status, and safe error codes—not prompt text or raw rows.

After successful generation, D1 stores the transformed chart data, chart specification, insight card, and theme needed for owner retrieval and opaque public embeds. Chart deletion immediately removes owner/public access and scrubs those content fields, leaving only a content-free tombstone plus billing/usage audit records. Cloudflare-managed backups may persist for the provider's documented backup window.

Authentication providers supply account identifiers. Lemon Squeezy processes payment details; Plotlume retains order references, amounts, credit changes, and webhook audit hashes, not full card numbers. API keys are shown once and only a hash is stored.

Embed URLs are bearer-like share capabilities: anyone with the opaque URL can view the transformed chart until it is deleted. Embed responses are `no-store` and `noindex`.
