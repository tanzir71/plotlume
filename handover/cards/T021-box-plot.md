# T021: Render the Box plot chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T021 (build), phase 2 |
| Depends on | T020 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/distribution/box-plot.ts`, `packages/render/src/charts/distribution/box-plot.test.ts`

**Modify:** `packages/render/src/charts/distribution/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/distribution/histogram.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/distribution/histogram.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T021`):

1. `pnpm --filter @plotlume/render test src/charts/distribution/box-plot.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `box-plot conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/distribution/box-plot.ts packages/render/src/charts/distribution/box-plot.test.ts packages/render/src/charts/distribution/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `box-plot` specs (spread per group): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-distribution (`packages/render/src/charts/distribution/`). The planner built the renderer kernel and the worked example
`histogram.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C2 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  'box-plot': t(
    'Box plot',
    'distribution',
    ['category', 'value'],
    ['value'],
    ['box'],
    'Spread per group',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'box-plot': fixture(
    'box-plot',
    'Weekly hours by team',
    'Hours worked per person.',
    grouped('team', 'hours', {
      Design: [34, 36, 38, 39, 40, 40, 41, 42, 44, 47],
      Engineering: [36, 38, 40, 41, 42, 43, 44, 45, 48, 52],
      Sales: [30, 33, 37, 38, 40, 42, 45, 46, 50, 55],
    }),
    { category: 'team', value: 'hours' },
    { box: 3 },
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

// packages/render/src/kernel/layout.ts
export function boxStats(values: readonly number[]): BoxStats;

export interface BoxStats {
  readonly min: number;
  readonly q1: number;
  readonly median: number;
  readonly q3: number;
  readonly max: number;
}

// packages/render/src/kernel/data.ts
/** Distinct non-empty labels of a column, in first-seen order. */
export function distinctLabels(rows: readonly ScalarRow[], key: string): string[];

export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

// packages/render/src/kernel/svg.ts
/** `<tag attrs/>` when there are no children, otherwise `<tag attrs>children</tag>`. */
export function el(
  tag: string,
  attributes: Attrs = {},
  children: string | readonly string[] = '',
): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

/** A data mark made of several shapes: `<g data-pl-mark=kind>` around `children`. */
export function markGroup(
  kind: MarkKind,
  attributes: Attrs,
  children: readonly string[],
  tooltip?: string,
): string;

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

`packages/render/src/charts/distribution/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:distribution-imports
// ...
  // @seam:distribution-renderers
```

`packages/render/src/charts/distribution/box-plot.ts` and `packages/render/src/charts/distribution/box-plot.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/distribution/box-plot.ts` with exactly this content:

```ts
import {
  boxStats,
  distinctLabels,
  el,
  finishChart,
  labelAt,
  layoutPlot,
  markGroup,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Box plot: per category, whiskers from min to max, a box from Q1 to Q3 and a median line. */
export const renderBoxPlot: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const categories = distinctLabels(rows, categoryKey);
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys: categories },
    { kind: 'linear', values: numbers(rows, valueKey) },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const stroke = palette.categorical[0]!;
  const marks = categories.map((category) => {
    const values = rows
      .filter((row) => labelAt(row, categoryKey) === category)
      .map((row) => numberAt(row, valueKey))
      .filter((v): v is number => v !== null);
    const stats = boxStats(values);
    const width = Math.min(x.bandwidth, 56);
    const cx = x.center(category);
    const left = cx - width / 2;
    const parts = [
      el('line', {
        x1: cx,
        y1: y.map(stats.min),
        x2: cx,
        y2: y.map(stats.q1),
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: cx,
        y1: y.map(stats.q3),
        x2: cx,
        y2: y.map(stats.max),
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: cx - width / 4,
        y1: y.map(stats.min),
        x2: cx + width / 4,
        y2: y.map(stats.min),
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: cx - width / 4,
        y1: y.map(stats.max),
        x2: cx + width / 4,
        y2: y.map(stats.max),
        stroke,
        'stroke-width': 1.5,
      }),
      el('rect', {
        x: left,
        y: y.map(stats.q3),
        width,
        height: Math.max(1, y.map(stats.q1) - y.map(stats.q3)),
        fill: palette.areaFill,
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: left,
        y1: y.map(stats.median),
        x2: left + width,
        y2: y.map(stats.median),
        stroke,
        'stroke-width': 2.5,
      }),
    ];
    const tooltip = `${category}: median ${fmt.value(stats.median)}, Q1 ${fmt.value(stats.q1)}, Q3 ${fmt.value(stats.q3)}, range ${fmt.value(stats.min)} to ${fmt.value(stats.max)}`;
    return markGroup('box', {}, parts, tooltip);
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
```

2. In `packages/render/src/charts/distribution/index.ts`, insert this line directly above `// @seam:distribution-imports`:

```ts
import { renderBoxPlot } from './box-plot.js';
```

3. In the same file, insert this line directly above `  // @seam:distribution-renderers`:

```ts
  'box-plot': renderBoxPlot,
```

4. Create `packages/render/src/charts/distribution/box-plot.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['box-plot'];
const svg = renderChart(fixture.spec).svg;

describe('box-plot renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('summarizes each group with quartiles', () => {
    expect(markTooltips(svg, 'box')[0]).toBe(
      'Design: median 40, Q1 38.25, Q3 41.75, range 34 to 47',
    );
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/distribution/box-plot.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/distribution/box-plot.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/distribution/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `box-plot` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `box-plot` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "summarizes each group with quartiles")
- WHEN `renderChart` is called for `box-plot` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "box-plot conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T021`.
The last line must be `GATE PASS T021`. On `GATE FAIL T021 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/distribution/histogram.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T021` prints `GATE PASS T021`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T021: Render the Box plot chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
