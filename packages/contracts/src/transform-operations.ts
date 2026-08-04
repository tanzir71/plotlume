import { parseDeterministicDate } from './dates.js';
import type { ScalarRow, ScalarValue } from './scalar.js';
import type {
  Aggregate,
  DateBucket,
  DerivedMetric,
  TransformFilter,
  TransformSort,
} from './transform-schema.js';

function equals(left: ScalarValue | undefined, right: ScalarValue): boolean {
  return Object.is(left ?? null, right);
}

export function applyFilters(rows: ScalarRow[], filters: readonly TransformFilter[]): ScalarRow[] {
  return filters.reduce(
    (current, filter) =>
      current.filter((row) => {
        const value = row[filter.column] ?? null;
        switch (filter.operator) {
          case 'eq':
            return equals(value, filter.value as ScalarValue);
          case 'neq':
            return !equals(value, filter.value as ScalarValue);
          case 'gt':
            return typeof value === 'number' && value > (filter.value as number);
          case 'gte':
            return typeof value === 'number' && value >= (filter.value as number);
          case 'lt':
            return typeof value === 'number' && value < (filter.value as number);
          case 'lte':
            return typeof value === 'number' && value <= (filter.value as number);
          case 'contains':
            return typeof value === 'string' && value.includes(filter.value as string);
          case 'in':
            return (filter.value as ScalarValue[]).some((candidate) => equals(value, candidate));
        }
      }),
    rows,
  );
}

function bucketDate(value: ScalarValue, unit: DateBucket['unit']): ScalarValue {
  if (value === null) return null;
  const date = parseDeterministicDate(value as string | number);
  if (!date) throw new TypeError('Invalid date reached the transform engine');
  if (unit === 'week') {
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() - day + 1);
  }
  if (unit === 'year') date.setUTCMonth(0);
  if (unit === 'quarter') date.setUTCMonth(Math.floor(date.getUTCMonth() / 3) * 3);
  if (unit === 'year' || unit === 'quarter' || unit === 'month') date.setUTCDate(1);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString();
}

export function applyDateBucket(rows: ScalarRow[], bucket: DateBucket): ScalarRow[] {
  const alias = bucket.as ?? bucket.column;
  return rows.map((row) => ({
    ...row,
    [alias]: bucketDate(row[bucket.column] ?? null, bucket.unit),
  }));
}

function aggregateValue(rows: readonly ScalarRow[], aggregate: Aggregate): ScalarValue {
  if (aggregate.operation === 'count') {
    return aggregate.column
      ? rows.filter((row) => (row[aggregate.column!] ?? null) !== null).length
      : rows.length;
  }
  const values = rows
    .map((row) => row[aggregate.column!])
    .filter((value): value is number => typeof value === 'number');
  if (aggregate.operation === 'sum') return values.reduce((sum, value) => sum + value, 0);
  if (values.length === 0) return null;
  if (aggregate.operation === 'avg') {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }
  return aggregate.operation === 'min' ? Math.min(...values) : Math.max(...values);
}

export function applyGrouping(
  rows: ScalarRow[],
  groupBy: readonly string[],
  aggregates: readonly Aggregate[],
): ScalarRow[] {
  if (groupBy.length === 0 && aggregates.length === 0) return rows;
  const groups = new Map<string, { keys: ScalarValue[]; rows: ScalarRow[] }>();
  for (const row of rows) {
    const keys = groupBy.map((column) => row[column] ?? null);
    const id = JSON.stringify(keys);
    const group = groups.get(id);
    if (group) group.rows.push(row);
    else groups.set(id, { keys, rows: [row] });
  }
  if (rows.length === 0 && groupBy.length === 0) groups.set('[]', { keys: [], rows: [] });
  return [...groups.values()].map((group) => {
    const output: ScalarRow = {};
    groupBy.forEach((column, index) => {
      output[column] = group.keys[index] ?? null;
    });
    aggregates.forEach((aggregate) => {
      output[aggregate.as] = aggregateValue(group.rows, aggregate);
    });
    return output;
  });
}

export function applyDerived(rows: ScalarRow[], metrics: readonly DerivedMetric[]): ScalarRow[] {
  return metrics.reduce((current, metric) => {
    if (metric.operation === 'percent_of_total') {
      const values = current.map((row) =>
        typeof row[metric.column] === 'number' ? (row[metric.column] as number) : 0,
      );
      const scale = Math.max(0, ...values.map(Math.abs));
      let scaledTotal = 0;
      let compensation = 0;
      if (scale !== 0) {
        for (const value of values) {
          const adjusted = value / scale - compensation;
          const next = scaledTotal + adjusted;
          compensation = next - scaledTotal - adjusted;
          scaledTotal = next;
        }
      }
      return current.map((row) => {
        const value = row[metric.column];
        return {
          ...row,
          [metric.as]:
            scale === 0 || scaledTotal === 0 || typeof value !== 'number'
              ? null
              : (value / scale / scaledTotal) * 100,
        };
      });
    }
    return current.map((row, index) => {
      const value = row[metric.column];
      const previous = index === 0 ? undefined : current[index - 1]?.[metric.column];
      const change =
        typeof value === 'number' && typeof previous === 'number' && previous !== 0
          ? ((value - previous) / previous) * 100
          : null;
      return { ...row, [metric.as]: change };
    });
  }, rows);
}

function compareScalars(left: ScalarValue, right: ScalarValue): number {
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  if (typeof left === typeof right) return left < right ? -1 : left > right ? 1 : 0;
  return typeof left < typeof right ? -1 : 1;
}

export function applySort(rows: ScalarRow[], sorts: readonly TransformSort[]): ScalarRow[] {
  if (sorts.length === 0) return rows;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      for (const sort of sorts) {
        const compared = compareScalars(
          left.row[sort.column] ?? null,
          right.row[sort.column] ?? null,
        );
        if (compared !== 0) return sort.direction === 'asc' ? compared : -compared;
      }
      return left.index - right.index;
    })
    .map(({ row }) => row);
}
