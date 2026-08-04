import { inputDataSchema, type InputData } from './api.js';
import { coerceCsvCell, parseCsvRecords } from './csv.js';
import { isReservedRecordKey, MAX_DATASET_COLUMNS } from './data-constraints.js';
import { PlotlumeValidationError } from './errors.js';
import type { ScalarRow } from './scalar.js';

export const MAX_DATASET_BYTES = 256 * 1_024;
export const MAX_DATASET_ROWS = 2_000;
export { MAX_DATASET_COLUMNS } from './data-constraints.js';

export interface DatasetMetadata {
  readonly rowCount: number;
  readonly columnCount: number;
  readonly byteSize: number;
  readonly columns: readonly string[];
}

export interface NormalizedDataset {
  readonly rows: ScalarRow[];
  readonly metadata: DatasetMetadata;
}

const encoder = new TextEncoder();

function invalid(message: string): never {
  throw new PlotlumeValidationError('INVALID_DATASET', message);
}

function enforceByteLimit(byteSize: number): void {
  if (byteSize > MAX_DATASET_BYTES) invalid('Dataset exceeds the maximum size of 256 KiB');
}

function collectColumns(rows: readonly ScalarRow[]): string[] {
  const seen = new Set<string>();
  for (const row of rows) {
    for (const column of Object.keys(row)) {
      if (!seen.has(column)) {
        seen.add(column);
        if (seen.size > MAX_DATASET_COLUMNS) {
          invalid('Dataset exceeds the maximum of 50 columns');
        }
      }
    }
  }
  if (seen.size === 0) invalid('Dataset must contain at least one column');
  return [...seen];
}

function validateRowCount(rows: readonly ScalarRow[]): void {
  if (rows.length === 0) invalid('Dataset must contain at least one row');
  if (rows.length > MAX_DATASET_ROWS) invalid('Dataset exceeds the maximum of 2,000 rows');
}

function parseInput(input: unknown): InputData {
  const parsed = inputDataSchema.safeParse(input);
  if (!parsed.success) {
    throw new PlotlumeValidationError(
      'INVALID_DATASET',
      `Dataset contains invalid input: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
      parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    );
  }
  return parsed.data;
}

function normalizeJson(input: Extract<InputData, { format: 'json' }>): NormalizedDataset {
  const byteSize = encoder.encode(JSON.stringify(input.rows)).byteLength;
  enforceByteLimit(byteSize);
  validateRowCount(input.rows);
  const rows = input.rows.map((row) => ({ ...row }));
  const columns = collectColumns(rows);
  return {
    rows,
    metadata: { rowCount: rows.length, columnCount: columns.length, byteSize, columns },
  };
}

function normalizeCsv(input: Extract<InputData, { format: 'csv' }>): NormalizedDataset {
  const byteSize = encoder.encode(input.content).byteLength;
  enforceByteLimit(byteSize);
  const content = input.content.startsWith('\uFEFF') ? input.content.slice(1) : input.content;
  if (content.length === 0) invalid('CSV file is empty');
  const records = parseCsvRecords(content, MAX_DATASET_ROWS + 1);
  const header = records[0];
  if (!header) invalid('CSV file is empty');
  if (header.length > MAX_DATASET_COLUMNS) invalid('Dataset exceeds the maximum of 50 columns');
  const columns = header.map((cell) => cell.text);
  if (columns.some((column) => column.trim().length === 0)) invalid('CSV headers cannot be blank');
  if (columns.some(isReservedRecordKey)) invalid('CSV headers cannot use reserved record keys');
  if (new Set(columns).size !== columns.length) invalid('CSV headers cannot contain duplicates');

  const dataRecords = records.slice(1);
  if (dataRecords.length === 0) invalid('Dataset must contain at least one row');
  const rows = dataRecords.map((record, index) => {
    if (record.length !== columns.length) invalid(`CSV row ${index + 2} is ragged`);
    return Object.fromEntries(
      columns.map((column, columnIndex) => [column, coerceCsvCell(record[columnIndex]!)]),
    ) as ScalarRow;
  });
  validateRowCount(rows);
  return {
    rows,
    metadata: { rowCount: rows.length, columnCount: columns.length, byteSize, columns },
  };
}

export function normalizeDataset(input: unknown): NormalizedDataset {
  const parsed = parseInput(input);
  return parsed.format === 'json' ? normalizeJson(parsed) : normalizeCsv(parsed);
}
