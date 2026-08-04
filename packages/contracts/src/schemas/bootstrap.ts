import { z } from 'zod';

export const bootstrapStatusSchema = z.object({
  service: z.literal('plotlume-api'),
  status: z.literal('ok'),
});

export type BootstrapStatus = z.infer<typeof bootstrapStatusSchema>;
