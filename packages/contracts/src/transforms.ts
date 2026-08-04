import { PlotlumeValidationError } from './errors.js';
import { scalarRowsSchema, type ScalarRow } from './scalar.js';
import {
  applyDateBucket,
  applyDerived,
  applyFilters,
  applyGrouping,
  applySort,
} from './transform-operations.js';
import { transformPlanSchema } from './transform-schema.js';
import { validateTransformPlan } from './transform-validation.js';

export * from './transform-schema.js';

export function executeTransformPlan(
  inputRows: readonly ScalarRow[],
  inputPlan: unknown,
): ScalarRow[] {
  const parsedRows = scalarRowsSchema.safeParse(inputRows);
  if (!parsedRows.success) {
    throw new PlotlumeValidationError(
      'INVALID_TRANSFORM',
      'Transform input must contain scalar rows',
    );
  }
  const parsedPlan = transformPlanSchema.safeParse(inputPlan);
  if (!parsedPlan.success) {
    throw new PlotlumeValidationError(
      'INVALID_TRANSFORM',
      `Invalid transform plan: ${parsedPlan.error.issues.map((issue) => issue.message).join('; ')}`,
      parsedPlan.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  const rows = parsedRows.data.map((row) => ({ ...row }));
  const plan = parsedPlan.data;
  validateTransformPlan(rows, plan);

  let output = applyFilters(rows, plan.filters ?? []);
  if (plan.dateBucket) output = applyDateBucket(output, plan.dateBucket);
  output = applyGrouping(output, plan.groupBy ?? [], plan.aggregates ?? []);
  output = applyDerived(output, plan.derived ?? []);
  if (!scalarRowsSchema.safeParse(output).success) {
    throw new PlotlumeValidationError(
      'INVALID_TRANSFORM',
      'Transform arithmetic must produce finite scalar values',
    );
  }
  output = applySort(output, plan.sort ?? []);
  return plan.limit === undefined ? output : output.slice(0, plan.limit);
}
