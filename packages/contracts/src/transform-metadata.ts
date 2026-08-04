import type { ScalarRow, ScalarValue } from './scalar.js';
import type { Aggregate, DateBucket, DerivedMetric } from './transform-schema.js';

export type ScalarType = 'string' | 'number' | 'boolean' | 'null';
export type TransformMetadata = Map<string, ReadonlySet<ScalarType>>;

export function scalarType(value: ScalarValue): ScalarType {
  if (value === null) return 'null';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  return 'boolean';
}

function cloneMetadata(metadata: TransformMetadata): TransformMetadata {
  return new Map([...metadata].map(([column, types]) => [column, new Set(types)]));
}

export function metadataFromRows(rows: readonly ScalarRow[]): TransformMetadata {
  const columns = new Set(rows.flatMap((row) => Object.keys(row)));
  return new Map(
    [...columns].map((column) => [
      column,
      new Set(rows.map((row) => scalarType(row[column] ?? null))),
    ]),
  );
}

export function refreshMetadataAfterFilter(
  metadata: TransformMetadata,
  rows: readonly ScalarRow[],
): TransformMetadata {
  if (rows.length === 0) return cloneMetadata(metadata);
  return new Map(
    [...metadata.keys()].map((column) => [
      column,
      new Set(rows.map((row) => scalarType(row[column] ?? null))),
    ]),
  );
}

export function metadataAfterDateBucket(
  metadata: TransformMetadata,
  bucket: DateBucket,
): TransformMetadata {
  const output = cloneMetadata(metadata);
  const sourceTypes = metadata.get(bucket.column) ?? new Set<ScalarType>();
  const outputTypes = new Set<ScalarType>(['string']);
  if (sourceTypes.has('null')) outputTypes.add('null');
  output.set(bucket.as ?? bucket.column, outputTypes);
  return output;
}

function aggregateTypes(aggregate: Aggregate): ReadonlySet<ScalarType> {
  return aggregate.operation === 'sum' || aggregate.operation === 'count'
    ? new Set(['number'])
    : new Set(['number', 'null']);
}

export function metadataAfterGrouping(
  metadata: TransformMetadata,
  groupBy: readonly string[],
  aggregates: readonly Aggregate[],
): TransformMetadata {
  if (groupBy.length === 0 && aggregates.length === 0) return cloneMetadata(metadata);
  const output: TransformMetadata = new Map();
  groupBy.forEach((column) => output.set(column, new Set(metadata.get(column))));
  aggregates.forEach((aggregate) => output.set(aggregate.as, aggregateTypes(aggregate)));
  return output;
}

export function metadataAfterDerived(
  metadata: TransformMetadata,
  metric: DerivedMetric,
): TransformMetadata {
  const output = cloneMetadata(metadata);
  output.set(metric.as, new Set(['number', 'null']));
  return output;
}
