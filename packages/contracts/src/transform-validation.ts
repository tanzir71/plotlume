import { PlotlumeValidationError } from './errors.js';
import type { ScalarRow, ScalarValue } from './scalar.js';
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

function requireColumn(columns: ReadonlySet<string>, column: string, path: string): void {
  if (!columns.has(column)) invalid(`Unknown column: ${column}`, path);
}

function columnValues(rows: readonly ScalarRow[], column: string): ScalarValue[] {
  return rows.map((row) => row[column] ?? null);
}

function requireNumeric(rows: readonly ScalarRow[], column: string, path: string): void {
  const values = columnValues(rows, column).filter((value) => value !== null);
  if (values.length === 0 || values.some((value) => typeof value !== 'number')) {
    invalid(`Column ${column} must contain numeric values`, path);
  }
}

function scalarType(value: ScalarValue): string {
  return value === null ? 'null' : typeof value;
}

function validateEqualityOperand(
  rows: readonly ScalarRow[],
  filter: TransformFilter,
  path: string,
): void {
  const columnTypes = new Set(columnValues(rows, filter.column).map(scalarType));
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

export function validateTransformInput(rows: readonly ScalarRow[]): Set<string> {
  const columns = new Set(rows.flatMap((row) => Object.keys(row)));
  if (rows.length === 0) invalid('Transforms require at least one input row', 'rows');
  if (columns.size === 0) invalid('Transforms require at least one input column', 'rows');
  return columns;
}

export function validateFilterStage(
  rows: readonly ScalarRow[],
  columns: ReadonlySet<string>,
  filter: TransformFilter,
  index: number,
): void {
  const path = `filters.${index}.column`;
  requireColumn(columns, filter.column, path);
  if (filter.operator === 'eq' || filter.operator === 'neq' || filter.operator === 'in') {
    validateEqualityOperand(rows, filter, `filters.${index}.value`);
  } else if (['gt', 'gte', 'lt', 'lte'].includes(filter.operator)) {
    requireNumeric(rows, filter.column, path);
  } else {
    const values = columnValues(rows, filter.column).filter((value) => value !== null);
    if (values.length === 0 || values.some((value) => typeof value !== 'string')) {
      invalid(`Column ${filter.column} must contain string values for contains`, path);
    }
  }
}

function validDate(value: ScalarValue): boolean {
  if (value === null) return true;
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  return Number.isFinite(new Date(value).getTime());
}

export function validateDateBucketStage(
  rows: readonly ScalarRow[],
  columns: ReadonlySet<string>,
  bucket: DateBucket,
): Set<string> {
  requireColumn(columns, bucket.column, 'dateBucket.column');
  const values = columnValues(rows, bucket.column);
  if (!values.some((value) => value !== null) || values.some((value) => !validDate(value))) {
    invalid(`Column ${bucket.column} must contain valid date values`, 'dateBucket.column');
  }
  const alias = bucket.as ?? bucket.column;
  if (alias !== bucket.column && columns.has(alias)) {
    invalid(`Date bucket alias already exists: ${alias}`, 'dateBucket.as');
  }
  return new Set([...columns, alias]);
}

function addAlias(columns: Set<string>, alias: string, path: string): void {
  if (columns.has(alias)) invalid(`Duplicate output alias: ${alias}`, path);
  columns.add(alias);
}

export function validateGroupingStage(
  rows: readonly ScalarRow[],
  columns: ReadonlySet<string>,
  groupBy: readonly string[],
  aggregates: readonly Aggregate[],
): Set<string> {
  if (new Set(groupBy).size !== groupBy.length) {
    invalid('groupBy columns must be unique', 'groupBy');
  }
  groupBy.forEach((column, index) => requireColumn(columns, column, `groupBy.${index}`));
  const outputColumns = new Set(groupBy);
  for (const [index, aggregate] of aggregates.entries()) {
    const path = `aggregates.${index}`;
    if (aggregate.column) requireColumn(columns, aggregate.column, `${path}.column`);
    if (aggregate.operation !== 'count') requireNumeric(rows, aggregate.column!, `${path}.column`);
    addAlias(outputColumns, aggregate.as, `${path}.as`);
  }
  return groupBy.length > 0 || aggregates.length > 0 ? outputColumns : new Set(columns);
}

export function validateDerivedStage(
  rows: readonly ScalarRow[],
  columns: ReadonlySet<string>,
  metric: DerivedMetric,
  index: number,
): Set<string> {
  const path = `derived.${index}`;
  requireColumn(columns, metric.column, `${path}.column`);
  requireNumeric(rows, metric.column, `${path}.column`);
  const outputColumns = new Set(columns);
  addAlias(outputColumns, metric.as, `${path}.as`);
  return outputColumns;
}

export function validateSortStage(
  columns: ReadonlySet<string>,
  sorts: readonly TransformSort[],
): void {
  sorts.forEach((sort, index) => requireColumn(columns, sort.column, `sort.${index}.column`));
}
