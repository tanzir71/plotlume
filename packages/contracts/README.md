# @plotlume/contracts

Strict Zod schemas and inferred TypeScript types for Plotlume API requests, responses, chart specifications, datasets, transforms, billing calculations, and stable errors.

```ts
import { createChartRequestSchema, createChartResponseSchema } from '@plotlume/contracts';

const request = createChartRequestSchema.parse(input);
const response = createChartResponseSchema.parse(await callPlotlume(request));
```

Schemas reject unknown object fields and unsafe chart values. Consumers that only need a focused surface can use documented subpath exports such as `@plotlume/contracts/api` and `@plotlume/contracts/chart-spec`.
