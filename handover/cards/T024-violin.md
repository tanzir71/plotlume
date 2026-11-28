# T024: Render the Violin chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T024 (build), phase 2 |
| Depends on | T023 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/distribution/violin.ts`, `packages/render/src/charts/distribution/violin.test.ts`

**Modify:** `packages/render/src/charts/distribution/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/distribution/histogram.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/distribution/histogram.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T024`):

1. `pnpm --filter @plotlume/render test src/charts/distribution/violin.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `violin conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/distribution/violin.ts packages/render/src/charts/distribution/violin.test.ts packages/render/src/charts/distribution/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `violin` specs (distribution shape per group): the fixture passes conformance in light and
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
  violin: t(
    'Violin',
    'distribution',
    ['category', 'value'],
    ['value'],
    ['area'],
    'Distribution shape per group',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  violin: fixture(
    'violin',
    'Order value by plan',
    'Order value in dollars.',
    grouped('plan', 'value', {
      Free: [8, 9, 10, 11, 12, 12, 13, 14, 15, 17, 19, 22],
      Pro: [25, 28, 30, 31, 33, 34, 35, 36, 38, 40, 44, 49],
      Team: [60, 64, 66, 70, 72, 75, 77, 80, 84, 88, 95, 104],
    }),
    { category: 'plan', value: 'value' },
    { area: 3 },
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

// packages/render/src/kernel/svg.ts
/** Closed area: `top` left to right, then `bottom` right to left. */
export function areaPath(top: readonly Point[], bottom: readonly Point[]): string;

/** `<tag attrs/>` when there are no children, otherwise `<tag attrs>children</tag>`. */
export function el(
  tag: string,
  attributes: Attrs = {},
  children: string | readonly string[] = '',
): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Point = readonly [number, number];

// packages/render/src/kernel/layout.ts
export function boxStats(values: readonly number[]): BoxStats;

export interface BoxStats {
  readonly min: number;
  readonly q1: number;
  readonly median: number;
  readonly q3: number;
  readonly max: number;
}

/**
 * Gaussian kernel density with Silverman's bandwidth, evaluated at `points` evenly spaced values
 * from `domain[0]` to `domain[1]` (default: the data extent widened by one bandwidth on each side).
 */
export function kde(
  values: readonly number[],
  points = 48,
  domain?: readonly [number, number],
): DensityPoint[];

export interface DensityPoint {
  readonly x: number;
  readonly density: number;
}

// packages/render/src/kernel/data.ts
/** Distinct non-empty labels of a column, in first-seen order. */
export function distinctLabels(rows: readonly ScalarRow[], key: string): string[];

/** [min, max] of the values; [0, 1] when empty. */
export function extent(values: readonly number[]): [number, number];

export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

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

`packages/render/src/charts/distribution/violin.ts` and `packages/render/src/charts/distribution/violin.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/distribution/violin.ts` with exactly this content:

```ts
import {
  areaPath,
  boxStats,
  distinctLabels,
  el,
  extent,
  finishChart,
  kde,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Violin: per category, a mirrored density shape on a shared value axis, with a median tick. */
export const renderViolin: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const categories = distinctLabels(rows, categoryKey);
  const groups = categories.map((category) =>
    rows
      .filter((row) => labelAt(row, categoryKey) === category)
      .map((row) => numberAt(row, valueKey))
      .filter((v): v is number => v !== null),
  );
  const curves = groups.map((values) => kde(values, 48));
  const [lo, hi] = extent([
    ...numbers(rows, valueKey),
    ...curves.flatMap((curve) => curve.map((p) => p.x)),
  ]);
  const peak = Math.max(1e-9, ...curves.flatMap((curve) => curve.map((p) => p.density)));
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys: categories },
    { kind: 'linear', values: [lo, hi] },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const marks: string[] = [];
  categories.forEach((category, i) => {
    const cx = x.center(category);
    const half = Math.min(x.bandwidth, 120) / 2;
    const right: Point[] = (curves[i] ?? []).map((p) => [
      cx + (p.density / peak) * half,
      y.map(p.x),
    ]);
    const left: Point[] = (curves[i] ?? []).map((p) => [
      cx - (p.density / peak) * half,
      y.map(p.x),
    ]);
    const median = boxStats(groups[i] ?? []).median;
    marks.push(
      mark(
        'area',
        'path',
        {
          d: areaPath(right, left),
          fill: palette.areaFill,
          stroke: palette.categorical[0],
          'stroke-width': 1.5,
        },
        `${category}: median ${fmt.value(median)}`,
      ),
      el('line', {
        x1: cx - half / 3,
        y1: y.map(median),
        x2: cx + half / 3,
        y2: y.map(median),
        stroke: palette.categorical[0],
        'stroke-width': 2.5,
      }),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
```

2. In `packages/render/src/charts/distribution/index.ts`, insert this line directly above `// @seam:distribution-imports`:

```ts
import { renderViolin } from './violin.js';
```

3. In the same file, insert this line directly above `  // @seam:distribution-renderers`:

```ts
  violin: renderViolin,
```

4. Create `packages/render/src/charts/distribution/violin.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['violin'];
const svg = renderChart(fixture.spec).svg;

describe('violin renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws one mirrored shape per category with its median', () => {
    expect(markTooltips(svg, 'area')).toEqual([
      'Free: median 12.5',
      'Pro: median 34.5',
      'Team: median 76',
    ]);
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/distribution/violin.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/distribution/violin.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/distribution/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `violin` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `violin` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "draws one mirrored shape per category with its median")
- WHEN `renderChart` is called for `violin` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "violin conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T024`.
The last line must be `GATE PASS T024`. On `GATE FAIL T024 <step>`, open the log the gate names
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

- `verify.ps1 -Card T024` prints `GATE PASS T024`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T024: Render the Violin chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
