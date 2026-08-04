import { MAX_DATASET_COLUMNS } from './data-constraints.js';
import { parseDeterministicDate } from './dates.js';
import { PlotlumeValidationError } from './errors.js';
import type { ScalarRow, ScalarValue } from './scalar.js';
import {
  metadataAfterDateBucket,
  metadataAfterDerived,
  metadataAfterGrouping,
  metadataFromRows,
  scalarType,
  type ScalarType,
  type TransformMetadata,
} from './transform-metadata.js';
import type {
  Aggregate,
  DateBucket,
  DerivedMetric,
  TransformFilter,
  TransformSort,
} from './transform-schema.js';

function invalid(message: string, path = 'transform'): never {
  throw new PlotlumeValidationError('INVALID_TRANSFORM', message, [{ path, message }]);
}

function requireColumn(metadata: TransformMetadata, column: string, path: string): void {
  if (!metadata.has(column)) invalid(`Unknown column: ${column}`, path);
}

function enforceColumnLimit(metadata: TransformMetadata, path: string): TransformMetadata {
  if (metadata.size > MAX_DATASET_COLUMNS) {
    invalid('Transform output cannot exceed 50 columns', path);
  }
  return metadata;
}

function compatibleTypes(
  metadata: TransformMetadata,
  column: string,
  allowed: ReadonlySet<ScalarType>,
  required: ScalarType,
): boolean {
  const types = metadata.get(column) ?? new Set<ScalarType>();
  return types.has(required) && [...types].every((type) => allowed.has(type));
}

function requireNumeric(metadata: TransformMetadata, column: string, path: string): void {
  if (!compatibleTypes(metadata, column, new Set(['number', 'null']), 'number')) {
    invalid(`Column ${column} must contain numeric values`, path);
  }
}

function validateEqualityOperand(
  metadata: TransformMetadata,
  filter: TransformFilter,
  path: string,
): void {
  const columnTypes = metadata.get(filter.column) ?? new Set<ScalarType>();
  const operands = Array.isArray(filter.value) ? filter.value : [filter.value];
  for (const operand of operands) {
    const operandType = scalarType(operand);
    if (!columnTypes.has(operandType)) {
      invalid(
        `Filter operand type ${operandType} is incompatible with column ${filter.column}`,
        path,
      );
    }
  }
}

export function validateTransformInput(rows: readonly ScalarRow[]): TransformMetadata {
  if (rows.length === 0) invalid('Transforms require at least one input row', 'rows');
  const metadata = metadataFromRows(rows);
  if (metadata.size === 0) invalid('Transforms require at least one input column', 'rows');
  return enforceColumnLimit(metadata, 'rows');
}

export function validateFilterStage(
  metadata: TransformMetadata,
  filter: TransformFilter,
  index: number,
): void {
  const path = `filters.${index}.column`;
  requireColumn(metadata, filter.column, path);
  if (filter.operator === 'eq' || filter.operator === 'neq' || filter.operator === 'in') {
    validateEqualityOperand(metadata, filter, `filters.${index}.value`);
  } else if (['gt', 'gte', 'lt', 'lte'].includes(filter.operator)) {
    requireNumeric(metadata, filter.column, path);
  } else if (!compatibleTypes(metadata, filter.column, new Set(['string', 'null']), 'string')) {
    invalid(`Column ${filter.column} must contain string values for contains`, path);
  }
}

function validDate(value: ScalarValue): boolean {
  if (value === null) return true;
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  return parseDeterministicDate(value) !== undefined;
}

export function validateDateBucketStage(
  rows: readonly ScalarRow[],
  metadata: TransformMetadata,
  bucket: DateBucket,
): TransformMetadata {
  requireColumn(metadata, bucket.column, 'dateBucket.column');
  const types = metadata.get(bucket.column) ?? new Set<ScalarType>();
  if (
    ![...types].some((type) => type === 'string' || type === 'number') ||
    [...types].some((type) => type !== 'string' && type !== 'number' && type !== 'null') ||
    rows.some((row) => !validDate(row[bucket.column] ?? null))
  ) {
    invalid(`Column ${bucket.column} must contain valid date values`, 'dateBucket.column');
  }
  const alias = bucket.as ?? bucket.column;
  if (alias !== bucket.column && metadata.has(alias)) {
    invalid(`Date bucket alias already exists: ${alias}`, 'dateBucket.as');
  }
  return enforceColumnLimit(metadataAfterDateBucket(metadata, bucket), 'dateBucket.as');
}

function addAlias(metadata: TransformMetadata, alias: string, path: string): void {
  if (metadata.has(alias)) invalid(`Duplicate output alias: ${alias}`, path);
}

export function validateGroupingStage(
  metadata: TransformMetadata,
  groupBy: readonly string[],
  aggregates: readonly Aggregate[],
): TransformMetadata {
  if (new Set(groupBy).size !== groupBy.length) {
    invalid('groupBy columns must be unique', 'groupBy');
  }
  groupBy.forEach((column, index) => requireColumn(metadata, column, `groupBy.${index}`));
  const aliases: TransformMetadata = new Map(
    groupBy.map((column) => [column, metadata.get(column) ?? new Set<ScalarType>()]),
  );
  for (const [index, aggregate] of aggregates.entries()) {
    const path = `aggregates.${index}`;
    if (aggregate.column) requireColumn(metadata, aggregate.column, `${path}.column`);
    if (aggregate.operation !== 'count')
      requireNumeric(metadata, aggregate.column!, `${path}.column`);
    addAlias(aliases, aggregate.as, `${path}.as`);
    aliases.set(aggregate.as, new Set(['number']));
  }
  return enforceColumnLimit(metadataAfterGrouping(metadata, groupBy, aggregates), 'aggregates');
}

export function validateDerivedStage(
  metadata: TransformMetadata,
  metric: DerivedMetric,
  index: number,
): TransformMetadata {
  const path = `derived.${index}`;
  requireColumn(metadata, metric.column, `${path}.column`);
  requireNumeric(metadata, metric.column, `${path}.column`);
  addAlias(metadata, metric.as, `${path}.as`);
  return enforceColumnLimit(metadataAfterDerived(metadata, metric), `${path}.as`);
}

export function validateSortStage(
  metadata: TransformMetadata,
  sorts: readonly TransformSort[],
): void {
  sorts.forEach((sort, index) => requireColumn(metadata, sort.column, `sort.${index}.column`));
}
