# T078: Build the studio state screens

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T078 (build), phase 11 |
| Depends on | T077 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/StudioStates.tsx`, `apps/web/src/studio/studio-states.css`, `apps/web/src/studio/StudioStates.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T078`):

1. `pnpm --filter @plotlume/web test src/studio/StudioStates.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/StudioStates.tsx apps/web/src/studio/studio-states.css apps/web/src/studio/StudioStates.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`EmptyState`, `GeneratingState` and `TooLargeState` render the first run (drop zone and samples), the five generation steps and the file-too-large explanation.

## Context

Module web-studio. "Group in browser" is shown disabled with a Preview tag: grouping is not built yet.

## Contracts (do not modify)

```ts
// apps/web/src/design/samples.ts
/** Sample datasets offered on the studio's first run. */
export const SAMPLE_DATASETS = …;

export type SampleId = (typeof SAMPLE_DATASETS)[number]['id'];
```

```ts
// apps/web/src/design/thumbs.tsx
/** Renders at the fixed 240×150 thumbnail size; `.pl-thumb svg` scales it to the cell width. */
export function ChartThumb({ type }: { type: ChartTypeV2 });
```

```ts
// apps/web/src/design/ui.tsx
export function Button({
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps);

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

```ts
// apps/web/src/studio/DataPanel.tsx
export const ACCEPTED_FILES = '.csv,.json,text/csv,application/json';
```

## Current state

- `apps/web/src/studio/StudioStates.tsx` does not exist yet.
- `apps/web/src/studio/studio-states.css` does not exist yet.
- `apps/web/src/studio/StudioStates.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/StudioStates.tsx` with exactly this content:

```tsx
import { Check, Code, FileText, Loader, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

import { SAMPLE_DATASETS, type SampleId } from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { Button, Tag } from '../design/ui';
import { ACCEPTED_FILES } from './DataPanel';
import './studio-states.css';

/** First run: drop a file, paste rows or start from a sample. */
export function EmptyState({
  heading,
  onSample,
  onUpload,
  error,
}: {
  heading: string;
  onSample: (id: SampleId) => void;
  onUpload: (file: File) => void;
  error: string | null;
}) {
  return (
    <section className="st-empty" aria-labelledby="studio-empty-title">
      <h1 id="studio-empty-title" className="pl-h1">
        {heading}
      </h1>
      <p className="pl-body-m pl-muted">
        Bring data and say what you want to see. Nothing is stored until you save, and raw rows are
        never stored at all.
      </p>
      <div className="st-empty-grid">
        <label
          className="st-empty-drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file) onUpload(file);
          }}
        >
          <Upload size={20} aria-hidden="true" />
          <strong>Drop a CSV or JSON file</strong>
          <span className="pl-body-s pl-muted">
            or choose one from your computer · up to 1,000 rows
          </span>
          <input
            type="file"
            accept={ACCEPTED_FILES}
            className="sr-only"
            aria-label="Choose a CSV or JSON file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUpload(file);
              event.target.value = '';
            }}
          />
        </label>
        <div className="st-empty-samples">
          <p className="pl-label-s pl-muted">Or start from a sample</p>
          <ul>
            {SAMPLE_DATASETS.map((sample) => (
              <li key={sample.id}>
                <button type="button" onClick={() => onSample(sample.id)}>
                  <ChartThumb type={sample.id === 'latency' ? 'bar' : 'area'} />
                  <span>
                    <strong>{sample.name}</strong>
                    <span className="pl-mono-s pl-faint">{sample.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/charts/line" className="st-empty-spec pl-body-s">
            <Code size={14} aria-hidden="true" /> Write a spec by hand, no AI and no credits
          </Link>
        </div>
      </div>
      {error ? (
        <p className="st-empty-error pl-body-s" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

export const GENERATING_STEPS = [
  'Read the rows and columns',
  'Planned the chart',
  'Running the transform plan',
  'Writing findings',
  'Checking every number against your rows',
] as const;

/** Progress while a chart is made: finished steps, the current step and the ones still to run. */
export function GeneratingState({ done, onCancel }: { done: number; onCancel: () => void }) {
  return (
    <section className="st-generating pl-card" aria-live="polite" aria-label="Making your chart">
      <div className="st-generating-head">
        <h2 className="pl-h4">Making your chart</h2>
        <Button variant="ghost" size="s" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      <ol>
        {GENERATING_STEPS.map((step, i) => (
          <li key={step} data-state={i < done ? 'done' : i === done ? 'running' : 'waiting'}>
            {i < done ? (
              <Check size={15} aria-hidden="true" />
            ) : i === done ? (
              <Loader size={15} aria-hidden="true" />
            ) : (
              <span className="st-generating-dot" aria-hidden="true" />
            )}
            {step}
          </li>
        ))}
      </ol>
      <p className="st-generating-note pl-body-s pl-muted">
        Credits are held while the chart is made. Whatever isn’t used goes back to your balance.
      </p>
    </section>
  );
}

export interface LargeFile {
  readonly name: string;
  readonly byteSize: number;
  readonly rows: number;
  readonly columns: number;
}

/** Shown when a file is over the dataset limits. */
export function TooLargeState({ file, onReset }: { file: LargeFile; onReset: () => void }) {
  return (
    <section className="st-large pl-card" aria-labelledby="studio-large-title">
      <div className="st-large-file">
        <FileText size={16} aria-hidden="true" />
        <div>
          <strong>{file.name}</strong>
          <span className="pl-mono-s pl-faint">
            {(file.byteSize / 1_048_576).toFixed(1)} MB · {file.rows.toLocaleString('en-US')} rows ·{' '}
            {file.columns} columns
          </span>
        </div>
        <span className="pl-body-s pl-faint">Not uploaded</span>
      </div>
      <h2 id="studio-large-title" className="pl-h4">
        That file is bigger than a chart needs
      </h2>
      <p className="pl-body-s pl-muted">
        Charts work from up to 1,000 rows and 128 KB. Group or filter the rows first, then upload
        the smaller file. The raw rows never leave your machine.
      </p>
      <div className="st-large-actions">
        <Button disabled>
          Group in browser <Tag tone="brand">Preview</Tag>
        </Button>
        <Button variant="secondary" onClick={onReset}>
          Choose another file
        </Button>
      </div>
    </section>
  );
}
```

2. Create `apps/web/src/studio/studio-states.css` with exactly this content:

```css
.st-empty {
  width: 100%;
  max-width: 880px;
  margin: 48px auto;
  padding: 40px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-xl);
  background: var(--pl-surface);
}
.st-empty h1 {
  margin: 0 0 8px;
}
.st-empty > p {
  margin: 0 0 28px;
}
.st-empty-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 24px;
}
.st-empty-drop {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 8px;
  min-height: 240px;
  border: 1px dashed var(--pl-border-strong);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-canvas);
  text-align: center;
  cursor: pointer;
}
.st-empty-samples p {
  margin: 0 0 10px;
}
.st-empty-samples ul {
  display: grid;
  gap: 8px;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
}
.st-empty-samples button {
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 12px;
  align-items: center;
  width: 100%;
  padding: 8px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  color: var(--pl-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.st-empty-samples button > span {
  display: grid;
  gap: 2px;
}
.st-empty-samples strong {
  font-size: 14px;
  font-weight: 500;
}
.st-empty-spec {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--pl-text-2);
}
.st-empty-error {
  margin: 16px 0 0;
  color: var(--pl-danger);
}
.st-generating,
.st-large {
  width: 100%;
  max-width: 560px;
  margin: 48px auto;
  padding: 24px;
}
.st-generating-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.st-generating-head h2 {
  margin: 0;
}
.st-generating ol {
  display: grid;
  gap: 12px;
  margin: 20px 0;
  padding: 0;
  list-style: none;
}
.st-generating li {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
}
.st-generating li[data-state='done'] svg {
  color: var(--pl-positive);
}
.st-generating li[data-state='running'] svg {
  color: var(--pl-brand);
  animation: st-spin 1s linear infinite;
}
.st-generating li[data-state='waiting'] {
  color: var(--pl-text-3);
}
.st-generating-dot {
  width: 15px;
  height: 15px;
  border: 1.5px solid var(--pl-border-strong);
  border-radius: 999px;
}
.st-generating-note {
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-sunken);
}
.st-large-file {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding: 12px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-sunken);
}
.st-large-file div {
  display: grid;
  flex: 1;
}
.st-large h2 {
  margin: 0 0 8px;
}
.st-large-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
@keyframes st-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .st-generating li[data-state='running'] svg {
    animation: none;
  }
}
@media (max-width: 760px) {
  .st-empty {
    margin: 16px;
    padding: 20px;
  }
  .st-empty-grid {
    grid-template-columns: 1fr;
  }
}
```

3. Create `apps/web/src/studio/StudioStates.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { EmptyState, GeneratingState, TooLargeState } from './StudioStates';

describe('studio states', () => {
  it('starts from a sample or a file on first run', () => {
    const onSample = vi.fn();
    const onUpload = vi.fn();
    renderPage(
      <EmptyState
        heading="Make your first chart"
        onSample={onSample}
        onUpload={onUpload}
        error={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /API latency by region/ }));
    expect(onSample).toHaveBeenCalledWith('latency');
    const file = new File(['a,b\n1,2'], 'data.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText('Choose a CSV or JSON file'), {
      target: { files: [file] },
    });
    expect(onUpload).toHaveBeenCalledWith(file);
  });

  it('marks finished, running and waiting steps', () => {
    const onCancel = vi.fn();
    const { container } = renderPage(<GeneratingState done={2} onCancel={onCancel} />);
    const states = [...container.querySelectorAll('li')].map((li) => li.getAttribute('data-state'));
    expect(states).toEqual(['done', 'done', 'running', 'waiting', 'waiting']);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('explains files over the limit', () => {
    const onReset = vi.fn();
    renderPage(
      <TooLargeState
        file={{ name: 'events.csv', byteSize: 8_808_038, rows: 412_118, columns: 9 }}
        onReset={onReset}
      />,
    );
    expect(screen.getByText(/8\.4 MB · 412,118 rows · 9 columns/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Choose another file' }));
    expect(onReset).toHaveBeenCalled();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/StudioStates.tsx apps/web/src/studio/studio-states.css apps/web/src/studio/StudioStates.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "starts from a sample or a file on first run" is exercised THE SYSTEM SHALL do what that test asserts. (test: "starts from a sample or a file on first run")
- WHEN the behaviour in "marks finished, running and waiting steps" is exercised THE SYSTEM SHALL do what that test asserts. (test: "marks finished, running and waiting steps")
- WHEN the behaviour in "explains files over the limit" is exercised THE SYSTEM SHALL do what that test asserts. (test: "explains files over the limit")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T078`.
The last line must be `GATE PASS T078`. On `GATE FAIL T078 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T078` prints `GATE PASS T078`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T078: Build the studio state screens
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
