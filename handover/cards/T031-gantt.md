# T031: Render the Gantt chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T031 (build), phase 3 |
| Depends on | T030 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/flow/gantt.ts`, `packages/render/src/charts/flow/gantt.test.ts`

**Modify:** `packages/render/src/charts/flow/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/flow/waterfall.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/flow/waterfall.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T031`):

1. `pnpm --filter @plotlume/render test src/charts/flow/gantt.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `gantt conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/flow/gantt.ts packages/render/src/charts/flow/gantt.test.ts packages/render/src/charts/flow/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `gantt` specs (tasks on a timeline): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-flow (`packages/render/src/charts/flow/`). The planner built the renderer kernel and the worked example
`waterfall.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C3 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  gantt: t('Gantt', 'flow', ['label', 'start', 'end'], [], ['bar'], 'Tasks on a timeline'),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  gantt: fixture(
    'gantt',
    'Launch plan',
    'Workstreams for the spring launch.',
    rows(
      ['task', 'start', 'end'],
      [
        ['Research', '2025-03-03', '2025-03-14'],
        ['Design', '2025-03-10', '2025-03-28'],
        ['Build', '2025-03-24', '2025-04-25'],
        ['Content', '2025-04-07', '2025-04-25'],
        ['Testing', '2025-04-21', '2025-05-09'],
        ['Launch', '2025-05-12', '2025-05-16'],
      ],
    ),
    { label: 'task', start: 'start', end: 'end' },
    { bar: 6 },
  ),
```

Kernel helpers used by this card (import them only from `'../../kernel/index.js'`):

```ts
// packages/render/src/kernel/context.ts
/** Renders one chart type. Returns the complete `<svg>` string (call `finishChart` last). */
export type ChartRenderer = (ctx: RenderContext) => string;

export interface RenderContext {
  readonly spec: ChartSpecV2;
  readonly rows: readonly ScalarRow[];
  readonly width: number;
  readonly height: number;
  readonly mode: ThemeMode;
  readonly chrome: ChromeMode;
  readonly idPrefix: string;
  readonly palette: ChartPalette;
  readonly fmt: Formatter;
  readonly font: string;
  /** Area for legend and plot: inside the padding, below the title block, above the source line. */
  readonly body: Rect;
  /** Title, description and source text (empty for chrome 'plot'). Written by `finishChart`. */
  readonly chromeSvg: string;
}

/** Wraps the layers into the root `<svg>` with title, description, background and chrome text. */
export function finishChart(ctx: RenderContext, layers: readonly string[]): string;

/**
 * Splits `ctx.body` into a legend row and the plot. The legend is shown when there are at least
 * two items and `spec.legend.show` is not false; it always sits above the plot.
 */
export function layoutPlot(ctx: RenderContext, items: readonly LegendItem[]): Layout;

export interface LegendItem {
  readonly label: string;
  readonly color: string;
  /** 'dot' for points and slices, 'line' for line series, 'square' for bars and areas. */
  readonly shape: 'dot' | 'line' | 'square';
}

export interface Layout {
  /** Where marks, axes and tick labels go. */
  readonly plot: Rect;
  /** Legend SVG, '' when no legend is shown. */
  readonly legend: string;
}

// packages/render/src/kernel/format.ts
export interface Formatter {
  /** A data value, using `spec.format.value` (default: up to 2 fraction digits). */
  value(n: number): string;
  /** An axis tick: like `value`, but compact notation when |n| >= 10,000 and no notation is set. */
  tick(n: number): string;
  /** A share between 0 and 1 as a percent with up to 1 fraction digit, e.g. 0.425 → "42.5%". */
  percent(share: number): string;
  /** A UTC date at the given granularity, e.g. month → "Mar 25", quarter → "Q1 2025". */
  date(ms: number, unit: TimeUnit): string;
  /** A cell for display: numbers via `value`, null as '–', anything else via String(). */
  label(value: ScalarValue): string;
}

// packages/render/src/kernel/data.ts
export function cell(row: ScalarRow, key: string): ScalarValue;

export function labelAt(row: ScalarRow, key: string): string;

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

// packages/render/src/kernel/cartesian.ts
export function xyFrame(ctx: RenderContext, area: Rect, xSpec: XSpec, ySpec: YSpec): XYFrame;

export type XSpec =
  /** Time scale for date strings, linear for numbers, point scale for anything else. */
  | { readonly kind: 'auto'; readonly values: readonly ScalarValue[] }
  | { readonly kind: 'band'; readonly keys: readonly string[] }
  | { readonly kind: 'point'; readonly keys: readonly string[] }
  /** `percent`: values are shares 0..1 and tick labels read "20%". */
  | {
      readonly kind: 'linear';
      readonly values: readonly number[];
      readonly zero?: boolean;
      readonly percent?: boolean;
    };

export type YSpec =
  | {
      readonly kind: 'linear';
      readonly values: readonly number[];
      readonly zero?: boolean;
      readonly percent?: boolean;
    }
  /** Bands from top to bottom in key order. */
  | { readonly kind: 'band'; readonly keys: readonly string[] }
  /** Points from top to bottom in key order. */
  | { readonly kind: 'point'; readonly keys: readonly string[] };

export interface XYFrame {
  readonly plot: Rect;
  readonly x: AxisScale;
  readonly y: AxisScale;
  /** Pixel x of a data cell (band: band center). Null when the value does not fit the scale. */
  xPos(value: ScalarValue): number | null;
  /** Pixel y of a data cell (band: band center). Null when the value does not fit the scale. */
  yPos(value: ScalarValue): number | null;
  /** The x scale; throws if it is not of that kind. */
  xBand(): BandScale;
  xLinear(): LinearScale;
  yBand(): BandScale;
  yLinear(): LinearScale;
  /** Pixel of the value 0 on a linear y axis, clamped into the plot (bottom edge when 0 is outside). */
  yZero(): number;
  /** Pixel of the value 0 on a linear x axis, clamped into the plot (left edge when 0 is outside). */
  xZero(): number;
  /** Gridlines. Draw before the marks. */
  readonly grid: string;
  /** Tick labels, baseline and axis titles. Draw after the marks. */
  readonly axes: string;
  /** `spec.annotations` and `spec.references`. Draw last. */
  readonly overlays: string;
}
```

## Current state

`packages/render/src/charts/flow/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:flow-imports
// ...
  // @seam:flow-renderers
```

`packages/render/src/charts/flow/gantt.ts` and `packages/render/src/charts/flow/gantt.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/flow/gantt.ts` with exactly this content:

```ts
import {
  cell,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Gantt: one bar per task from its start date to its end date, tasks top to bottom in data order. */
export const renderGantt: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const labelKey = spec.encoding.label!;
  const startKey = spec.encoding.start!;
  const endKey = spec.encoding.end!;
  const layout = layoutPlot(ctx, []);
  const keys = rows.map((row) => labelAt(row, labelKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'auto', values: rows.flatMap((row) => [cell(row, startKey), cell(row, endKey)]) },
    { kind: 'band', keys },
  );
  const y = frame.yBand();
  const marks: string[] = [];
  rows.forEach((row, r) => {
    const a = frame.xPos(cell(row, startKey));
    const b = frame.xPos(cell(row, endKey));
    if (a === null || b === null) return;
    const key = keys[r] ?? '';
    marks.push(
      mark(
        'bar',
        'rect',
        {
          x: Math.min(a, b),
          y: y.start(key),
          width: Math.max(2, Math.abs(b - a)),
          height: y.bandwidth,
          rx: 2,
          fill: palette.categorical[0],
        },
        `${key}: ${labelAt(row, startKey)} to ${labelAt(row, endKey)}`,
      ),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
```

2. In `packages/render/src/charts/flow/index.ts`, insert this line directly above `// @seam:flow-imports`:

```ts
import { renderGantt } from './gantt.js';
```

3. In the same file, insert this line directly above `  // @seam:flow-renderers`:

```ts
  gantt: renderGantt,
```

4. Create `packages/render/src/charts/flow/gantt.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['gantt'];
const svg = renderChart(fixture.spec).svg;

describe('gantt renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('places each task between its dates', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('Research: 2025-03-03 to 2025-03-14');
    const xs = markAttributes(svg, 'bar', 'x').map(Number);
    expect(xs[1]).toBeGreaterThan(xs[0]!);
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/flow/gantt.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/flow/gantt.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/flow/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `gantt` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `gantt` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "places each task between its dates")
- WHEN `renderChart` is called for `gantt` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "gantt conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T031`.
The last line must be `GATE PASS T031`. On `GATE FAIL T031 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/flow/waterfall.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T031` prints `GATE PASS T031`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T031: Render the Gantt chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
