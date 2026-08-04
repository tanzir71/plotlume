import { z } from 'zod';

import { isReservedRecordKey } from './data-constraints.js';

export const scalarValueSchema = z.union([z.string(), z.number().finite(), z.boolean(), z.null()]);

export type ScalarValue = z.infer<typeof scalarValueSchema>;
export type ScalarRow = Record<string, ScalarValue>;

const recordObjectSchema = z.custom<ScalarRow>((value) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}, 'Expected an ordinary object record');

export const scalarRowSchema = recordObjectSchema
  .superRefine((row, context) => {
    if (Object.getOwnPropertySymbols(row).length > 0) {
      context.addIssue({ code: 'custom', message: 'Record keys must be strings' });
    }
    for (const key in row) {
      if (!Object.prototype.hasOwnProperty.call(row, key)) {
        context.addIssue({
          code: 'custom',
          message: 'Inherited enumerable record properties are not allowed',
          path: [key],
        });
      }
    }
    for (const key of Object.getOwnPropertyNames(row)) {
      if (isReservedRecordKey(key)) {
        context.addIssue({
          code: 'custom',
          message: 'Reserved record key is not allowed',
          path: [key],
        });
      }
      const descriptor = Object.getOwnPropertyDescriptor(row, key);
      if (!descriptor?.enumerable) {
        context.addIssue({
          code: 'custom',
          message: 'Record properties must be enumerable',
          path: [key],
        });
        continue;
      }
      if (!('value' in descriptor)) {
        context.addIssue({
          code: 'custom',
          message: 'Record properties must be data properties',
          path: [key],
        });
        continue;
      }
      if (!scalarValueSchema.safeParse(descriptor.value).success) {
        context.addIssue({
          code: 'custom',
          message: 'Record cells must be finite scalar values',
          path: [key],
        });
      }
    }
  })
  .transform((row) => {
    const snapshot = Object.create(null) as ScalarRow;
    for (const key of Object.keys(row)) {
      const descriptor = Object.getOwnPropertyDescriptor(row, key)!;
      snapshot[key] = descriptor.value as ScalarValue;
    }
    return snapshot;
  });

export const scalarRowsSchema = z.array(scalarRowSchema);
