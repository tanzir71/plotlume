import { z } from 'zod';

import { isReservedRecordKey } from './data-constraints.js';

export const scalarValueSchema = z.union([z.string(), z.number().finite(), z.boolean(), z.null()]);

export type ScalarValue = z.infer<typeof scalarValueSchema>;
export type ScalarRow = Record<string, ScalarValue>;

const recordObjectSchema = z.custom<ScalarRow>(
  (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
  'Expected a record with string keys',
);

export const scalarRowSchema = recordObjectSchema.superRefine((row, context) => {
  if (Object.getOwnPropertySymbols(row).length > 0) {
    context.addIssue({ code: 'custom', message: 'Record keys must be strings' });
  }
  for (const key of Object.getOwnPropertyNames(row)) {
    if (isReservedRecordKey(key)) {
      context.addIssue({
        code: 'custom',
        message: 'Reserved record key is not allowed',
        path: [key],
      });
    }
    const value = row[key];
    if (!scalarValueSchema.safeParse(value).success) {
      context.addIssue({
        code: 'custom',
        message: 'Record cells must be finite scalar values',
        path: [key],
      });
    }
  }
});

export const scalarRowsSchema = z.array(scalarRowSchema);
