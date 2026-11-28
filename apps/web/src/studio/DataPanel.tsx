import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { FileText, GripVertical, Table2, Upload } from 'lucide-react';

import type { StudioDataset } from './model';
import { profileColumns } from './fit';
import './data-panel.css';

export const ACCEPTED_FILES = '.csv,.json,text/csv,application/json';

/** Channels that point at `column` in the encoding, e.g. ['x'] or ['y']. Series keys read as 'y'. */
export function columnRoles(spec: ChartSpecV2, column: string): string[] {
  const roles: string[] = [];
  for (const [channel, value] of Object.entries(spec.encoding)) {
    if (channel === 'series') {
      if ((value as { key: string }[]).some((series) => series.key === column)) roles.push('y');
    } else if (value === column) {
      roles.push(channel);
    }
  }
  return roles;
}

function formatBytes(bytes: number): string {
  return bytes < 1_024 ? `${bytes} B` : `${(bytes / 1_024).toFixed(1)} KB`;
}

function cell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  return typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
}

/** Left studio panel: the file, its columns and roles, the transform plan and the resulting rows. */
export function DataPanel({
  dataset,
  spec,
  onUpload,
}: {
  dataset: StudioDataset;
  spec: ChartSpecV2;
  onUpload: (file: File) => void;
}) {
  const columns = profileColumns(dataset.rows);
  const resultKeys = Object.keys(spec.data[0] ?? {}).slice(0, 2);
  const rows = spec.data;
  const shown = rows.length > 6 ? [...rows.slice(0, 4), null, rows[rows.length - 1]!] : rows;
  return (
    <aside className="st-data" aria-label="Data">
      <section className="st-data-section">
        <div className="st-data-head">
          <h2 className="pl-label-m">Data</h2>
          <label className="pl-icon-btn" aria-label="Upload a new file">
            <Upload size={15} aria-hidden="true" />
            <input
              type="file"
              accept={ACCEPTED_FILES}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onUpload(file);
                event.target.value = '';
              }}
            />
          </label>
        </div>
        <div className="st-data-file">
          <FileText size={16} aria-hidden="true" />
          <div>
            <strong>{dataset.name}</strong>
            <span className="pl-mono-s pl-faint">
              {dataset.rows.length} rows · {columns.length} columns ·{' '}
              {formatBytes(dataset.byteSize)}
            </span>
          </div>
        </div>
      </section>
      <section className="st-data-section">
        <h2 className="pl-label-m">Columns</h2>
        <ul className="st-data-columns">
          {columns.map((column) => {
            const roles = columnRoles(spec, column.name);
            return (
              <li key={column.name} data-used={roles.length > 0}>
                <GripVertical size={13} aria-hidden="true" />
                <span className="pl-mono-m">{column.name}</span>
                <span className="pl-mono-s pl-faint">{column.kind}</span>
                {roles.length > 0 ? (
                  <span className="st-data-role pl-mono-s">{roles.join(' · ')}</span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="st-data-section">
        <h2 className="pl-label-m">Transform plan</h2>
        <ol className="st-data-plan">
          {dataset.plan.map((step) => (
            <li key={step} className="pl-body-s">
              {step}
            </li>
          ))}
        </ol>
        <p className="pl-body-s pl-faint">
          Runs on the server, deterministically. Your raw rows are never stored.
        </p>
      </section>
      <section className="st-data-section">
        <div className="st-data-head">
          <h2 className="pl-label-m">Result · {rows.length} rows</h2>
          <Table2 size={15} aria-hidden="true" />
        </div>
        <table className="st-data-table">
          <thead>
            <tr>
              {resultKeys.map((key) => (
                <th key={key} scope="col">
                  {key}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr key={i}>
                {resultKeys.map((key) => (
                  <td key={key}>{row ? cell(row[key]) : '…'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </aside>
  );
}
