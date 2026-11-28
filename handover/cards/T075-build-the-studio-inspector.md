# T075: Build the studio inspector

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T075 (build), phase 11 |
| Depends on | T074 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/Inspector.tsx`, `apps/web/src/studio/inspector.css`, `apps/web/src/studio/Inspector.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T075`):

1. `pnpm --filter @plotlume/web test src/studio/Inspector.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/Inspector.tsx apps/web/src/studio/inspector.css apps/web/src/studio/Inspector.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The right studio panel has Chart, Style and Checks tabs: four quick types, "Browse all 46 types" with the fit count, encoding selects, the Y axis baseline, annotations, the checks before publishing, the preview theme and the legend switch.

## Context

Module web-studio. Every edit goes through the `dispatch` prop as a `StudioAction` (T071).

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];

export type ChartTypeV2 = keyof typeof CHART_CATALOG;

export type EncodingChannel = (typeof ENCODING_CHANNELS)[number];
```

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

```ts
// apps/web/src/design/ui.tsx
/** List item with a check (positive), a warning triangle, or a cross (muted). */
export function CheckItem({
  tone = 'positive',
  children,
}: {
  tone?: CheckTone;
  children: ReactNode;
});

export function CheckList({ children, className }: { children: ReactNode; className?: string });

/** Segmented control (Figma "Segment"): one pressed button at a time. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'm',
}: {
  label: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'm' | 's';
});

/** Underlined tabs (Figma "Tab"). The panel is rendered by the caller. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
});

/** A switch with its label shown next to it; clicking the text flips the switch. */
export function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
});
```

```ts
// apps/web/src/studio/fit.ts
/** Every chart type with whether the spec's data can draw it. Recommended types come first, in rank order. */
export function fitAllTypes(spec: ChartSpecV2): TypeFit[];

/** Classifies each column from its non-empty values: all numbers, all ISO dates, all US state codes, or text. */
export function profileColumns(rows: readonly ScalarRow[]): ColumnProfile[];

/** Up to `limit` recommended types for the data, best first, always including the current type. */
export function recommendedTypes(spec: ChartSpecV2, limit = 3): ChartTypeV2[];
```

```ts
// apps/web/src/studio/model.ts
/** The "Checks before publishing" list: axis baseline, finding status and references outside the data. */
export function publishChecks(
  spec: ChartSpecV2,
  findings: readonly StudioFinding[],
): PublishCheck[];

export type StudioAction =

export interface StudioFinding {
  readonly text: string;
  readonly receipt: string;
  readonly status: 'verified' | 'flagged';
  /** For flagged findings: the text with the recomputed number. */
  readonly correction?: string;
}
```

## Current state

- `apps/web/src/studio/Inspector.tsx` does not exist yet.
- `apps/web/src/studio/inspector.css` does not exist yet.
- `apps/web/src/studio/Inspector.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/Inspector.tsx` with exactly this content:

```tsx
import {
  CHART_CATALOG,
  CHART_TYPES_V2,
  type ChartTypeV2,
  type EncodingChannel,
} from '@plotlume/contracts/chart-catalog';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { AreaChart, BarChart3, ChevronRight, LineChart, Shapes, Table, X } from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';

import { CheckItem, CheckList, Segmented, Tabs, ToggleField } from '../design/ui';
import { fitAllTypes, profileColumns, recommendedTypes } from './fit';
import { publishChecks, type StudioAction, type StudioFinding } from './model';
import './inspector.css';

type InspectorTab = 'chart' | 'style' | 'checks';

const TYPE_ICONS: Partial<
  Record<ChartTypeV2, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>>
> = {
  line: LineChart,
  'multi-line': LineChart,
  area: AreaChart,
  column: BarChart3,
  bar: BarChart3,
  table: Table,
};

export interface InspectorProps {
  spec: ChartSpecV2;
  findings: readonly StudioFinding[];
  previewTheme: 'light' | 'dark';
  onPreviewTheme: (theme: 'light' | 'dark') => void;
  dispatch: (action: StudioAction) => void;
  onBrowse: () => void;
}

/** The four quick types: the current type, two recommendations and Table. */
export function quickTypes(spec: ChartSpecV2): ChartTypeV2[] {
  const list = recommendedTypes(spec, 3);
  return list.includes('table') ? list : [...list, 'table'];
}

/** Right studio panel: chart type, encoding, notes and checks, plus a style tab. */
export function Inspector({
  spec,
  findings,
  previewTheme,
  onPreviewTheme,
  dispatch,
  onBrowse,
}: InspectorProps) {
  const [tab, setTab] = useState<InspectorTab>('chart');
  const fitCount = useMemo(() => fitAllTypes(spec).filter((fit) => fit.fits).length, [spec]);
  const checks = publishChecks(spec, findings);
  const warnings = checks.filter((check) => check.tone === 'warning').length;
  const columns = profileColumns(spec.data);
  const info = CHART_CATALOG[spec.type];
  const channels = info.required.filter(
    (channel): channel is EncodingChannel => channel !== 'series' || Boolean(spec.encoding.series),
  );
  const checkList = (
    <CheckList>
      {checks.map((check) => (
        <CheckItem key={check.text} tone={check.tone}>
          {check.text}
        </CheckItem>
      ))}
    </CheckList>
  );
  return (
    <aside className="st-inspector" aria-label="Inspector">
      <Tabs
        label="Inspector"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'chart', label: 'Chart' },
          { value: 'style', label: 'Style' },
          { value: 'checks', label: warnings > 0 ? `Checks · ${warnings}` : 'Checks' },
        ]}
      />
      {tab === 'chart' ? (
        <>
          <section className="st-inspector-section">
            <h2 className="pl-label-s pl-muted">Chart type</h2>
            <div className="st-inspector-types">
              {quickTypes(spec).map((type) => {
                const Icon = TYPE_ICONS[type] ?? Shapes;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={spec.type === type}
                    onClick={() => dispatch({ type: 'setChartType', chartType: type })}
                  >
                    <Icon size={16} aria-hidden={true} />
                    {CHART_CATALOG[type].label}
                  </button>
                );
              })}
            </div>
            <button type="button" className="st-inspector-browse" onClick={onBrowse}>
              <span>Browse all {CHART_TYPES_V2.length} types</span>
              <span className="pl-mono-s pl-faint">{fitCount} fit this data</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
            <p className="st-inspector-note pl-body-s pl-muted">{`${info.label}: ${info.useWhen.toLowerCase()}. Switching type is free.`}</p>
          </section>
          <section className="st-inspector-section">
            <h2 className="pl-label-s pl-muted">Encoding</h2>
            <div className="st-inspector-fields">
              {channels.map((channel) => {
                const current =
                  channel === 'series'
                    ? (spec.encoding.series?.[0]?.key ?? '')
                    : String(spec.encoding[channel] ?? '');
                return (
                  <label key={channel}>
                    <span>{channel === 'series' ? 'Y' : channel.toUpperCase()}</span>
                    <select
                      value={current}
                      onChange={(event) =>
                        dispatch({ type: 'setEncoding', channel, column: event.target.value })
                      }
                    >
                      {columns.map((column) => (
                        <option key={column.name} value={column.name}>
                          {`${column.name} · ${column.kind}`}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
              {spec.encoding.series || spec.encoding.y ? (
                <label>
                  <span>Y axis</span>
                  <select
                    value={spec.axis?.y?.min === 0 ? 'zero' : 'auto'}
                    onChange={(event) =>
                      dispatch({ type: 'setYMin', min: event.target.value === 'zero' ? 0 : null })
                    }
                  >
                    <option value="zero">starts at 0</option>
                    <option value="auto">fitted to data</option>
                  </select>
                </label>
              ) : null}
            </div>
          </section>
          {spec.annotations?.length || spec.references?.length ? (
            <section className="st-inspector-section">
              <h2 className="pl-label-s pl-muted">Annotations</h2>
              <ul className="st-inspector-notes">
                {spec.annotations?.map((note, i) => (
                  <li key={`a-${note.label}`}>
                    <span>{note.label}</span>
                    <span className="pl-mono-s pl-faint">{`x = ${String(note.x)}`}</span>
                    <button
                      type="button"
                      className="pl-icon-btn"
                      aria-label={`Remove ${note.label}`}
                      onClick={() => dispatch({ type: 'removeAnnotation', index: i })}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </li>
                ))}
                {spec.references?.map((reference) => (
                  <li key={`r-${reference.label}`}>
                    <span>{reference.label}</span>
                    <span className="pl-mono-s pl-faint">{`${reference.axis} = ${reference.value.toLocaleString('en-US')} · reference`}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="st-inspector-section">
            <h2 className="pl-label-s pl-muted">Checks before publishing</h2>
            {checkList}
          </section>
        </>
      ) : tab === 'style' ? (
        <section className="st-inspector-section st-inspector-style">
          <Segmented
            label="Preview theme"
            value={previewTheme}
            onChange={onPreviewTheme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <ToggleField
            label="Show legend"
            checked={spec.legend?.show ?? true}
            onChange={(show) => dispatch({ type: 'setLegend', show })}
          />
          <p className="pl-body-s pl-muted">
            Exports include both themes. Embeds follow the reader’s page.
          </p>
        </section>
      ) : (
        <section className="st-inspector-section">{checkList}</section>
      )}
    </aside>
  );
}
```

2. Create `apps/web/src/studio/inspector.css` with exactly this content:

```css
.st-inspector {
  overflow-y: auto;
  border-left: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.st-inspector > .pl-tabs {
  padding: 0 20px;
}
.st-inspector-section {
  padding: 20px;
  border-bottom: 1px solid var(--pl-border);
}
.st-inspector-section h2 {
  margin: 0 0 12px;
}
.st-inspector-types {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.st-inspector-types button {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 12px 4px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  color: var(--pl-text-2);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.st-inspector-types button[aria-pressed='true'] {
  border-color: var(--pl-brand);
  background: var(--pl-brand-soft);
  color: var(--pl-brand);
}
.st-inspector-browse {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-top: 10px;
  padding: 10px 12px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  color: var(--pl-text);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.st-inspector-browse .pl-mono-s {
  margin-left: auto;
}
.st-inspector-note {
  margin: 12px 0 0;
  padding: 12px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-sunken);
}
.st-inspector-fields {
  display: grid;
  gap: 10px;
}
.st-inspector-fields label {
  display: grid;
  grid-template-columns: 64px 1fr;
  align-items: center;
  font-size: 13px;
}
.st-inspector-fields select {
  height: 34px;
  padding: 0 8px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-sm);
  background: var(--pl-surface);
  color: var(--pl-text);
  font-family: var(--pl-mono);
  font-size: 12px;
}
.st-inspector-notes {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.st-inspector-notes li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-sm);
  font-size: 13px;
}
.st-inspector-notes li .pl-mono-s {
  margin-left: auto;
}
.st-inspector-style {
  display: grid;
  justify-items: start;
  gap: 16px;
}
.st-inspector-style p {
  margin: 0;
}
```

3. Create `apps/web/src/studio/Inspector.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { Inspector, quickTypes } from './Inspector';
import { sampleSession } from './model';

function renderInspector() {
  const dispatch = vi.fn();
  const onBrowse = vi.fn();
  const onPreviewTheme = vi.fn();
  const { spec, findings } = sampleSession('signups');
  renderPage(
    <Inspector
      spec={spec}
      findings={findings}
      previewTheme="light"
      onPreviewTheme={onPreviewTheme}
      dispatch={dispatch}
      onBrowse={onBrowse}
    />,
  );
  return { dispatch, onBrowse, onPreviewTheme };
}

describe('Inspector', () => {
  it('offers the quick types and the full browser', () => {
    const { dispatch, onBrowse } = renderInspector();
    expect(quickTypes(SIGNUPS_SPEC)).toEqual(['area', 'line', 'histogram', 'table']);
    expect(screen.getByRole('button', { name: 'Area' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Line' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'setChartType', chartType: 'line' });
    fireEvent.click(screen.getByRole('button', { name: /Browse all 46 types/ }));
    expect(onBrowse).toHaveBeenCalled();
  });

  it('edits the encoding, axis and annotations', () => {
    const { dispatch } = renderInspector();
    fireEvent.change(screen.getByRole('combobox', { name: 'Y axis' }), {
      target: { value: 'auto' },
    });
    expect(dispatch).toHaveBeenCalledWith({ type: 'setYMin', min: null });
    fireEvent.change(screen.getByRole('combobox', { name: 'X' }), { target: { value: 'signups' } });
    expect(dispatch.mock.calls.map((call) => call[0])).toContainEqual({
      type: 'setEncoding',
      channel: 'x',
      column: 'signups',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove v2 launch · 1,084' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'removeAnnotation', index: 0 });
  });

  it('counts warnings on the Checks tab and switches the preview theme', () => {
    const { onPreviewTheme, dispatch } = renderInspector();
    fireEvent.click(screen.getByRole('tab', { name: 'Checks · 1' }));
    expect(screen.getByText(/Goal 1,200 isn’t in your data/)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Style' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(onPreviewTheme).toHaveBeenCalledWith('dark');
    fireEvent.click(screen.getByRole('switch', { name: 'Show legend' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'setLegend', show: false });
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/Inspector.tsx apps/web/src/studio/inspector.css apps/web/src/studio/Inspector.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "offers the quick types and the full browser" is exercised THE SYSTEM SHALL do what that test asserts. (test: "offers the quick types and the full browser")
- WHEN the behaviour in "edits the encoding, axis and annotations" is exercised THE SYSTEM SHALL do what that test asserts. (test: "edits the encoding, axis and annotations")
- WHEN the behaviour in "counts warnings on the Checks tab and switches the preview theme" is exercised THE SYSTEM SHALL do what that test asserts. (test: "counts warnings on the Checks tab and switches the preview theme")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T075`.
The last line must be `GATE PASS T075`. On `GATE FAIL T075 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T075` prints `GATE PASS T075`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T075: Build the studio inspector
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
