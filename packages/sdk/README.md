# @plotlume/sdk

Official TypeScript client for the Plotlume API. It validates API responses, exposes typed API errors, supports request cancellation and timeouts, and works with any standards-compatible `fetch` implementation.

```ts
import { Plotlume } from '@plotlume/sdk';

const plotlume = new Plotlume({ apiKey: process.env.PLOTLUME_API_KEY! });

const result = await plotlume.createChart({
  prompt: 'Show monthly revenue as a line chart',
  mode: 'flash',
  data: {
    format: 'json',
    rows: [
      { month: 'Jan', revenue: 1200 },
      { month: 'Feb', revenue: 1700 },
    ],
  },
});
```

Keep the API key on a trusted server. Browser construction is blocked by default because client bundles expose embedded credentials. `dangerouslyAllowBrowser: true` is an explicit acknowledgement for unusual controlled environments, not a recommended deployment pattern.

See [Plotlume SDK documentation](https://plotlume.com/docs) for method and error-handling examples.
