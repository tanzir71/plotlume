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
import {
  validateDateBucketStage,
  validateDerivedStage,
  validateFilterStage,
  validateGroupingStage,
  validateSortStage,
  validateTransformInput,
} from './transform-validation.js';
import { refreshMetadataAfterFilter } from './transform-metadata.js';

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
  let metadata = validateTransformInput(rows);
  let output = rows;
  for (const [index, filter] of (plan.filters ?? []).entries()) {
    validateFilterStage(metadata, filter, index);
    output = applyFilters(output, [filter]);
    metadata = refreshMetadataAfterFilter(metadata, output);
  }
  if (plan.dateBucket) {
    metadata = validateDateBucketStage(output, metadata, plan.dateBucket);
    output = applyDateBucket(output, plan.dateBucket);
  }
  metadata = validateGroupingStage(metadata, plan.groupBy ?? [], plan.aggregates ?? []);
  output = applyGrouping(output, plan.groupBy ?? [], plan.aggregates ?? []);
  for (const [index, metric] of (plan.derived ?? []).entries()) {
    metadata = validateDerivedStage(metadata, metric, index);
    output = applyDerived(output, [metric]);
  }
  if (!scalarRowsSchema.safeParse(output).success) {
    throw new PlotlumeValidationError(
      'INVALID_TRANSFORM',
      'Transform arithmetic must produce finite scalar values',
    );
  }
  validateSortStage(metadata, plan.sort ?? []);
  output = applySort(output, plan.sort ?? []);
  return plan.limit === undefined ? output : output.slice(0, plan.limit);
}
