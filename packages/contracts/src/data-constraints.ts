import { z } from 'zod';

export const MAX_DATASET_COLUMNS = 50;

export const RESERVED_RECORD_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function isReservedRecordKey(key: string): boolean {
  return RESERVED_RECORD_KEYS.has(key);
}

export const recordKeySchema = z
  .string()
  .refine((key) => !isReservedRecordKey(key), 'Reserved record key is not allowed');

export function distinctColumnCount(rows: readonly Record<string, unknown>[]): number {
  return new Set(rows.flatMap((row) => Object.keys(row))).size;
}
