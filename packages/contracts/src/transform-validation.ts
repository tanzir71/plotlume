import { PlotlumeValidationError } from './errors.js';
import type { ScalarRow, ScalarValue } from './scalar.js';
import type { TransformPlan } from './transform-schema.js';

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

function validDateValue(value: ScalarValue): boolean {
  if (value === null) return true;
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  return Number.isFinite(new Date(value).getTime());
}

function addAlias(aliases: Set<string>, alias: string, path: string): void {
  if (aliases.has(alias)) invalid(`Duplicate output alias: ${alias}`, path);
  aliases.add(alias);
}

export function validateTransformPlan(rows: readonly ScalarRow[], plan: TransformPlan): void {
  const inputColumns = new Set(rows.flatMap((row) => Object.keys(row)));
  if (rows.length === 0) invalid('Transforms require at least one input row', 'rows');
  if (inputColumns.size === 0) invalid('Transforms require at least one input column', 'rows');

  for (const [index, filter] of (plan.filters ?? []).entries()) {
    const path = `filters.${index}.column`;
    requireColumn(inputColumns, filter.column, path);
    if (['gt', 'gte', 'lt', 'lte'].includes(filter.operator)) {
      requireNumeric(rows, filter.column, path);
    }
    if (
      filter.operator === 'contains' &&
      columnValues(rows, filter.column).some((value) => value !== null && typeof value !== 'string')
    ) {
      invalid(`Column ${filter.column} must contain string values for contains`, path);
    }
  }

  const bucketAlias = plan.dateBucket?.as ?? plan.dateBucket?.column;
  if (plan.dateBucket) {
    requireColumn(inputColumns, plan.dateBucket.column, 'dateBucket.column');
    const values = columnValues(rows, plan.dateBucket.column);
    if (!values.some((value) => value !== null) || values.some((value) => !validDateValue(value))) {
      invalid(
        `Column ${plan.dateBucket.column} must contain valid date values`,
        'dateBucket.column',
      );
    }
    if (bucketAlias !== plan.dateBucket.column && inputColumns.has(bucketAlias!)) {
      invalid(`Date bucket alias already exists: ${bucketAlias}`, 'dateBucket.as');
    }
  }

  const bucketColumns = new Set(inputColumns);
  if (bucketAlias) bucketColumns.add(bucketAlias);
  const groupBy = plan.groupBy ?? [];
  if (new Set(groupBy).size !== groupBy.length)
    invalid('groupBy columns must be unique', 'groupBy');
  groupBy.forEach((column, index) => requireColumn(bucketColumns, column, `groupBy.${index}`));

  const aggregateAliases = new Set(groupBy);
  for (const [index, aggregate] of (plan.aggregates ?? []).entries()) {
    const path = `aggregates.${index}`;
    if (aggregate.column) requireColumn(bucketColumns, aggregate.column, `${path}.column`);
    if (aggregate.operation !== 'count') requireNumeric(rows, aggregate.column!, `${path}.column`);
    addAlias(aggregateAliases, aggregate.as, `${path}.as`);
  }

  const outputColumns =
    plan.aggregates?.length || groupBy.length ? aggregateAliases : bucketColumns;
  const numericAggregateAliases = new Set((plan.aggregates ?? []).map((aggregate) => aggregate.as));
  const derivedAliases = new Set(outputColumns);
  for (const [index, metric] of (plan.derived ?? []).entries()) {
    const path = `derived.${index}`;
    requireColumn(outputColumns, metric.column, `${path}.column`);
    if (!numericAggregateAliases.has(metric.column)) {
      if (metric.column === bucketAlias && metric.column !== plan.dateBucket?.column) {
        invalid(`Column ${metric.column} must contain numeric values`, `${path}.column`);
      }
      requireNumeric(rows, metric.column, `${path}.column`);
    }
    addAlias(derivedAliases, metric.as, `${path}.as`);
  }
  for (const [index, sort] of (plan.sort ?? []).entries()) {
    requireColumn(derivedAliases, sort.column, `sort.${index}.column`);
  }
}
