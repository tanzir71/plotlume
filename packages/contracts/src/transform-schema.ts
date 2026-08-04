import { z } from 'zod';

import { isReservedRecordKey } from './data-constraints.js';
import { scalarValueSchema } from './scalar.js';

export const transformAliasSchema = z
  .string()
  .regex(/^[A-Za-z_][A-Za-z0-9_]{0,63}$/, 'Invalid output alias')
  .refine((alias) => !isReservedRecordKey(alias), 'Reserved output alias is not allowed');

export const filterOperatorSchema = z.enum([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'contains',
  'in',
]);

export const transformFilterSchema = z
  .strictObject({
    column: z.string().trim().min(1).max(128),
    operator: filterOperatorSchema,
    value: z.union([scalarValueSchema, z.array(scalarValueSchema).min(1).max(100)]),
  })
  .superRefine((filter, context) => {
    const arrayValue = Array.isArray(filter.value);
    if (filter.operator === 'in' && !arrayValue) {
      context.addIssue({ code: 'custom', message: 'in requires an array value', path: ['value'] });
    } else if (filter.operator !== 'in' && arrayValue) {
      context.addIssue({
        code: 'custom',
        message: `${filter.operator} requires a scalar value`,
        path: ['value'],
      });
    }
    if (['gt', 'gte', 'lt', 'lte'].includes(filter.operator) && typeof filter.value !== 'number') {
      context.addIssue({
        code: 'custom',
        message: `${filter.operator} requires a numeric value`,
        path: ['value'],
      });
    }
    if (filter.operator === 'contains' && typeof filter.value !== 'string') {
      context.addIssue({
        code: 'custom',
        message: 'contains requires a string value',
        path: ['value'],
      });
    }
  });

export const dateBucketSchema = z.strictObject({
  column: z.string().trim().min(1).max(128),
  unit: z.enum(['day', 'week', 'month', 'quarter', 'year']),
  as: transformAliasSchema.optional(),
});

export const aggregateSchema = z
  .strictObject({
    operation: z.enum(['sum', 'avg', 'min', 'max', 'count']),
    column: z.string().trim().min(1).max(128).optional(),
    as: transformAliasSchema,
  })
  .superRefine((aggregate, context) => {
    if (aggregate.operation !== 'count' && aggregate.column === undefined) {
      context.addIssue({
        code: 'custom',
        message: `${aggregate.operation} requires a column`,
        path: ['column'],
      });
    }
  });

export const derivedMetricSchema = z.strictObject({
  operation: z.enum(['percent_of_total', 'percent_change']),
  column: z.string().trim().min(1).max(128),
  as: transformAliasSchema,
});

export const transformSortSchema = z.strictObject({
  column: z.string().trim().min(1).max(128),
  direction: z.enum(['asc', 'desc']),
});

export const transformPlanSchema = z.strictObject({
  filters: z.array(transformFilterSchema).max(50).optional(),
  dateBucket: dateBucketSchema.optional(),
  groupBy: z.array(z.string().trim().min(1).max(128)).max(50).optional(),
  aggregates: z.array(aggregateSchema).max(50).optional(),
  derived: z.array(derivedMetricSchema).max(50).optional(),
  sort: z.array(transformSortSchema).max(10).optional(),
  limit: z.number().int().min(1).max(2_000).optional(),
});

export type TransformFilter = z.infer<typeof transformFilterSchema>;
export type DateBucket = z.infer<typeof dateBucketSchema>;
export type Aggregate = z.infer<typeof aggregateSchema>;
export type DerivedMetric = z.infer<typeof derivedMetricSchema>;
export type TransformSort = z.infer<typeof transformSortSchema>;
export type TransformPlan = z.infer<typeof transformPlanSchema>;
