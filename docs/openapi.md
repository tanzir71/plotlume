# OpenAPI contract

The canonical OpenAPI 3.1 document is `openapi/plotlume.openapi.json`. It covers:

- `POST /v1/charts` (`createChart`)
- `GET /v1/charts/{id}` (`getChart`)
- `DELETE /v1/charts/{id}` (`deleteChart`)
- `GET /v1/usage` (`getUsage`)

All operations use HTTP bearer authentication. Documented examples are executable tests against the shared Zod request, success, usage, and error schemas.

Run `pnpm test:openapi` after changing a public schema, route, status, example, or error code. Contract changes must update the shared schemas, Worker behavior, SDK validation/types, OpenAPI document, and docs in the same release. Additive fields still require a versioning review because response schemas are strict.

Tools can consume the committed JSON directly; no generated file is treated as canonical. Serve or copy this file to a documentation host without rewriting operation IDs or schema names.
