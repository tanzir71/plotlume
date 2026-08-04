import { z } from 'zod';

import { chartSpecV1Schema } from './chart-spec.js';
import { scalarRowsSchema } from './scalar.js';
import { themeTokensSchema } from './theme.js';

export const modeSchema = z.enum(['flash', 'pro']).default('flash');

export const inputDataSchema = z.discriminatedUnion('format', [
  z.strictObject({ format: z.literal('json'), rows: scalarRowsSchema }),
  z.strictObject({ format: z.literal('csv'), content: z.string() }),
]);

export const createChartRequestSchema = z.strictObject({
  prompt: z.string().trim().min(1).max(1_000),
  mode: modeSchema,
  data: inputDataSchema,
  theme: themeTokensSchema.optional(),
});

export const generatedCardSchema = z.strictObject({
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(1_000),
  findings: z.array(z.string().trim().min(1).max(500)).min(1).max(5),
});

const httpsUrlSchema = z
  .url()
  .refine((value) => value.startsWith('https://'), 'Expected an HTTPS URL');

export const createChartResponseSchema = z.strictObject({
  id: z.string().trim().min(1).max(256),
  status: z.literal('ready'),
  chart: chartSpecV1Schema,
  card: generatedCardSchema,
  embed_url: httpsUrlSchema,
  credits: z.strictObject({
    charged: z.number().int().nonnegative(),
    balance: z.number().int().nonnegative(),
  }),
});

export type Mode = z.infer<typeof modeSchema>;
export type InputData = z.infer<typeof inputDataSchema>;
export type CreateChartRequest = z.input<typeof createChartRequestSchema>;
export type ParsedCreateChartRequest = z.output<typeof createChartRequestSchema>;
export type GeneratedCard = z.infer<typeof generatedCardSchema>;
export type CreateChartResponse = z.infer<typeof createChartResponseSchema>;
