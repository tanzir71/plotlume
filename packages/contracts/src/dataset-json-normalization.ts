export type DatasetScalarValue = string | number | boolean | null;
export type DatasetRow = Record<string, DatasetScalarValue>;

export interface DatasetNormalizationLimits {
  readonly maxBytes: number;
  readonly maxRows: number;
  readonly maxColumns: number;
}

export interface DatasetMetadataValue {
  readonly rowCount: number;
  readonly columnCount: number;
  readonly byteSize: number;
  readonly columns: readonly string[];
}

const encoder = new TextEncoder();

function formattedInteger(value: number): string {
  return value.toLocaleString('en-US');
}

function formattedByteLimit(value: number): string {
  return value % 1_024 === 0 ? `${formattedInteger(value / 1_024)} KiB` : `${value} bytes`;
}

export function normalizeJsonRowsWithLimits<Row extends DatasetRow>(
  rowsInput: readonly Row[],
  limits: DatasetNormalizationLimits,
  invalid: (message: string) => never,
): { readonly rows: Row[]; readonly metadata: DatasetMetadataValue } {
  const byteSize = encoder.encode(JSON.stringify(rowsInput)).byteLength;
  if (byteSize > limits.maxBytes) {
    invalid(`Dataset exceeds the maximum size of ${formattedByteLimit(limits.maxBytes)}`);
  }
  if (rowsInput.length === 0) invalid('Dataset must contain at least one row');
  if (rowsInput.length > limits.maxRows) {
    invalid(`Dataset exceeds the maximum of ${formattedInteger(limits.maxRows)} rows`);
  }

  const rows = rowsInput.map((row) => ({ ...row }));
  const seen = new Set<string>();
  for (const row of rows) {
    for (const column of Object.keys(row)) {
      if (!seen.has(column)) {
        seen.add(column);
        if (seen.size > limits.maxColumns) {
          invalid(`Dataset exceeds the maximum of ${formattedInteger(limits.maxColumns)} columns`);
        }
      }
    }
  }
  if (seen.size === 0) invalid('Dataset must contain at least one column');
  const columns = [...seen];
  return {
    rows,
    metadata: { rowCount: rows.length, columnCount: columns.length, byteSize, columns },
  };
}
