# TypeScript SDK

`@plotlume/sdk` is an ESM package with declaration/source maps and focused root/client exports.

```ts
import { Plotlume, PlotlumeError } from '@plotlume/sdk';

const plotlume = new Plotlume({
  apiKey: process.env.PLOTLUME_API_KEY!,
  timeoutMs: 10_000,
});

try {
  const result = await plotlume.createChart({
    prompt: 'Show monthly revenue as a line chart',
    mode: 'flash',
    data: { format: 'json', rows: [{ month: 'Jan', revenue: 1200 }] },
  });
  console.log(result.embed_url);
} catch (error) {
  if (error instanceof PlotlumeError) {
    console.error(error.code, error.status, error.requestId, error.details);
  }
}
```

Methods are `createChart(input, options?)`, `getChart(id, options?)`, `getUsage(options?)`, and `deleteChart(id, options?)`. Each accepts `options.signal`; the client composes it with its timeout signal. An injected `fetch` supports tests and nonstandard runtimes.

Keep the key on a trusted server. Browser bundles disclose embedded values, so browser construction throws unless the caller explicitly sets `dangerouslyAllowBrowser: true`. That switch is for controlled experiments and is not a recommended architecture.

Before publishing, run SDK tests/typecheck/build and inspect `pnpm --filter @plotlume/sdk pack --dry-run` output. Publishing itself requires registry credentials and is intentionally outside CI.
