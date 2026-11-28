# T073: Build the studio data panel

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T073 (build), phase 11 |
| Depends on | T072 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/DataPanel.tsx`, `apps/web/src/studio/data-panel.css`, `apps/web/src/studio/DataPanel.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T073`):

1. `pnpm --filter @plotlume/web test src/studio/DataPanel.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/DataPanel.tsx apps/web/src/studio/data-panel.css apps/web/src/studio/DataPanel.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The left studio panel shows the file, its columns with type and channel role, the transform plan and the first and last result rows, and accepts a new upload.

## Context

Module web-studio. `columnRoles` and `ACCEPTED_FILES` are exported for the states and the page.

## Contracts (do not modify)

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

```ts
// apps/web/src/studio/model.ts
export interface StudioDataset {
  readonly name: string;
  readonly rows: readonly ScalarRow[];
  readonly byteSize: number;
  /** Steps the server ran to shape the rows, shown under "Transform plan". */
  readonly plan: readonly string[];
}
```

```ts
// apps/web/src/studio/fit.ts
/** Classifies each column from its non-empty values: all numbers, all ISO dates, all US state codes, or text. */
export function profileColumns(rows: readonly ScalarRow[]): ColumnProfile[];
```

## Current state

- `apps/web/src/studio/DataPanel.tsx` does not exist yet.
- `apps/web/src/studio/data-panel.css` does not exist yet.
- `apps/web/src/studio/DataPanel.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/DataPanel.tsx` with exactly this content:

```tsx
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
```

2. Create `apps/web/src/studio/data-panel.css` with exactly this content:

```css
.st-data {
  overflow-y: auto;
  border-right: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.st-data-section {
  padding: 20px;
  border-bottom: 1px solid var(--pl-border);
}
.st-data-section h2 {
  margin: 0 0 12px;
}
.st-data-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.st-data-head h2 {
  margin: 0;
}
.st-data-head + * {
  margin-top: 12px;
}
.st-data-file {
  display: flex;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-canvas);
}
.st-data-file div {
  display: grid;
  gap: 2px;
}
.st-data-file strong {
  font-size: 14px;
  font-weight: 500;
}
.st-data-columns {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.st-data-columns li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--pl-radius-sm);
  color: var(--pl-text-3);
}
.st-data-columns li .pl-mono-m {
  color: var(--pl-text);
}
.st-data-columns li[data-used='true'] {
  background: var(--pl-brand-soft);
}
.st-data-role {
  margin-left: auto;
  color: var(--pl-brand);
}
.st-data-plan {
  display: grid;
  gap: 8px;
  margin: 0 0 12px;
  padding-left: 18px;
}
.st-data-table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--pl-mono);
  font-size: 12px;
}
.st-data-table th {
  padding: 6px 0;
  color: var(--pl-text-3);
  font-weight: 400;
  text-align: left;
}
.st-data-table th:last-child,
.st-data-table td:last-child {
  text-align: right;
}
.st-data-table td {
  padding: 7px 0;
  border-top: 1px solid var(--pl-border);
}
```

3. Create `apps/web/src/studio/DataPanel.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { columnRoles, DataPanel } from './DataPanel';
import { sampleSession } from './model';

describe('DataPanel', () => {
  it('lists the file, column roles, plan and a shortened result', () => {
    const { dataset, spec } = sampleSession('signups');
    const { container } = renderPage(
      <DataPanel dataset={dataset} spec={spec} onUpload={vi.fn()} />,
    );
    expect(screen.getByText('signups.csv')).toBeTruthy();
    expect(screen.getByText(/26 rows · 4 columns · 1\.2 KB/)).toBeTruthy();
    expect(container.querySelectorAll('.st-data-columns li[data-used="true"]')).toHaveLength(2);
    expect(screen.getByText('Sum signups')).toBeTruthy();
    expect(container.querySelectorAll('.st-data-table tbody tr')).toHaveLength(6);
    expect(screen.getByText('1,168')).toBeTruthy();
  });

  it('names the channels a column fills', () => {
    expect(columnRoles(SIGNUPS_SPEC, 'week_of')).toEqual(['x']);
    expect(columnRoles(SIGNUPS_SPEC, 'signups')).toEqual(['y']);
    expect(columnRoles(SIGNUPS_SPEC, 'plan')).toEqual([]);
  });

  it('passes a chosen file to onUpload', () => {
    const onUpload = vi.fn();
    const { dataset, spec } = sampleSession('latency');
    const { container } = renderPage(
      <DataPanel dataset={dataset} spec={spec} onUpload={onUpload} />,
    );
    const file = new File(['a,b\n1,2'], 'next.csv', { type: 'text/csv' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(onUpload).toHaveBeenCalledWith(file);
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/DataPanel.tsx apps/web/src/studio/data-panel.css apps/web/src/studio/DataPanel.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "lists the file, column roles, plan and a shortened result" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists the file, column roles, plan and a shortened result")
- WHEN the behaviour in "names the channels a column fills" is exercised THE SYSTEM SHALL do what that test asserts. (test: "names the channels a column fills")
- WHEN the behaviour in "passes a chosen file to onUpload" is exercised THE SYSTEM SHALL do what that test asserts. (test: "passes a chosen file to onUpload")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T073`.
The last line must be `GATE PASS T073`. On `GATE FAIL T073 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T073` prints `GATE PASS T073`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T073: Build the studio data panel
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
