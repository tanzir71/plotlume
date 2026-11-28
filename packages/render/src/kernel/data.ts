import type { ScalarRow, ScalarValue } from '@plotlume/contracts';

/** Reading values out of `spec.data` rows. */

export function cell(row: ScalarRow, key: string): ScalarValue {
  return Object.prototype.hasOwnProperty.call(row, key) ? (row[key] ?? null) : null;
}

export function numberAt(row: ScalarRow, key: string): number | null {
  const value = cell(row, key);
  return typeof value === 'number' ? value : null;
}

/** Display text of a cell: '' for null, String() otherwise. */
export function labelOf(value: ScalarValue): string {
  return value === null ? '' : String(value);
}

export function labelAt(row: ScalarRow, key: string): string {
  return labelOf(cell(row, key));
}

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[] {
  const out: number[] = [];
  for (const row of rows) {
    const value = numberAt(row, key);
    if (value !== null) out.push(value);
  }
  return out;
}

/** Distinct non-empty labels of a column, in first-seen order. */
export function distinctLabels(rows: readonly ScalarRow[], key: string): string[] {
  const seen = new Set<string>();
  for (const row of rows) {
    const label = labelAt(row, key);
    if (label !== '') seen.add(label);
  }
  return [...seen];
}

const DATE_PATTERN = /^(\d{4})-(\d{2})(?:-(\d{2})(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2})?)?)?$/;

/** UTC milliseconds for 'YYYY-MM', 'YYYY-MM-DD' or an ISO date-time string; otherwise null. */
export function parseDate(value: ScalarValue): number | null {
  if (typeof value !== 'string') return null;
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = match[3] === undefined ? 1 : Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (value.includes('T')) {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  return Date.UTC(year, month - 1, day);
}

/** True when there is at least one non-null value and every non-null value parses as a date. */
export function isDateColumn(values: readonly ScalarValue[]): boolean {
  const present = values.filter((value) => value !== null);
  return present.length > 0 && present.every((value) => parseDate(value) !== null);
}

/** True when there is at least one non-null value and every non-null value is a number. */
export function isNumberColumn(values: readonly ScalarValue[]): boolean {
  const present = values.filter((value) => value !== null);
  return present.length > 0 && present.every((value) => typeof value === 'number');
}

/** [min, max] of the values; [0, 1] when empty. */
export function extent(values: readonly number[]): [number, number] {
  if (values.length === 0) return [0, 1];
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return [min, max];
}

export function sum(values: readonly number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}
