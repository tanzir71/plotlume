import { z } from 'zod';

export const scalarValueSchema = z.union([z.string(), z.number().finite(), z.boolean(), z.null()]);

export const scalarRowSchema = z.record(z.string(), scalarValueSchema);
export const scalarRowsSchema = z.array(scalarRowSchema);

export type ScalarValue = z.infer<typeof scalarValueSchema>;
export type ScalarRow = z.infer<typeof scalarRowSchema>;
