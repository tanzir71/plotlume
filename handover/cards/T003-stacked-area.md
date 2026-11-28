# T003: Render the Stacked area chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T003 (build), phase 1 |
| Depends on | T002 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/time/stacked-area.ts`, `packages/render/src/charts/time/stacked-area.test.ts`

**Modify:** `packages/render/src/charts/time/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/time/line.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/time/line.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T003`):

1. `pnpm --filter @plotlume/render test src/charts/time/stacked-area.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `stacked-area conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/time/stacked-area.ts packages/render/src/charts/time/stacked-area.test.ts packages/render/src/charts/time/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `stacked-area` specs (parts of a total over time): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-time (`packages/render/src/charts/time/`). The planner built the renderer kernel and the worked example
`line.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C1 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  'stacked-area': t(
    'Stacked area',
    'time',
    ['x', 'series'],
    ['series'],
    ['area'],
    'Parts of a total over time',
    { min: 2, max: 6 },
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'stacked-area': fixture(
    'stacked-area',
    'Energy mix',
    'Generation by source, terawatt hours.',
    monthly({
      solar: [8, 10, 13, 16, 19, 21, 20, 17],
      wind: [22, 21, 19, 17, 16, 15, 16, 19],
      gas: [40, 38, 36, 35, 36, 38, 39, 37],
    }),
    {
      x: 'month',
      series: [
        { key: 'solar', label: 'Solar' },
        { key: 'wind', label: 'Wind' },
        { key: 'gas', label: 'Gas' },
      ],
    },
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

/** Legend items for a list of series using `colors[i]`. */
export function seriesLegend(
  series: readonly { readonly label: string }[],
  colors: readonly string[],
  shape: LegendItem['shape'],
): LegendItem[];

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

/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

export type Point = readonly [number, number];

// packages/render/src/kernel/data.ts
export function cell(row: ScalarRow, key: string): ScalarValue;

// packages/render/src/kernel/colors.ts
/** Series color by index, cycling through `palette.categorical`. */
export function seriesColor(palette: ChartPalette, index: number): string;

// packages/render/src/kernel/layout.ts
/**
 * Stacks `keys` per row: positive values upward from 0, negative values downward from 0, nulls as 0.
 * With `normalize`, each row's segments are shares of the row's absolute total (0..1).
 * Returns one array per row, one segment per key, in key order.
 */
export function stack(
  rows: readonly ScalarRow[],
  keys: readonly string[],
  normalize = false,
): StackSegment[][];

export interface StackSegment {
  readonly key: string;
  /** Series index within `keys`. */
  readonly index: number;
  readonly value: number;
  /** Lower and upper bound of the segment in data units (or shares 0..1 when normalized). */
  readonly y0: number;
  readonly y1: number;
}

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

`packages/render/src/charts/time/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:time-imports
// ...
  // @seam:time-renderers
```

`packages/render/src/charts/time/stacked-area.ts` and `packages/render/src/charts/time/stacked-area.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/time/stacked-area.ts` with exactly this content:

```ts
import {
  areaPath,
  cell,
  finishChart,
  layoutPlot,
  mark,
  seriesColor,
  seriesLegend,
  stack,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Stacked area: 2-6 series stacked from zero in series order (first series at the bottom). */
export const renderStackedArea: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const series = spec.encoding.series!;
  const keys = series.map((item) => item.key);
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'square'));
  const stacked = stack(rows, keys);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'auto', values: rows.map((row) => cell(row, xKey)) },
    {
      kind: 'linear',
      values: stacked.flatMap((segments) => segments.flatMap((s) => [s.y0, s.y1])),
      zero: true,
    },
  );
  const y = frame.yLinear();
  const marks = series.map((item, i) => {
    const top: Point[] = [];
    const bottom: Point[] = [];
    rows.forEach((row, r) => {
      const px = frame.xPos(cell(row, xKey));
      const segment = stacked[r]?.[i];
      if (px === null || segment === undefined) return;
      top.push([px, y.map(segment.y1)]);
      bottom.push([px, y.map(segment.y0)]);
    });
    return mark(
      'area',
      'path',
      { d: areaPath(top, bottom), fill: colors[i], stroke: palette.background, 'stroke-width': 1 },
      item.label,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
```

2. In `packages/render/src/charts/time/index.ts`, insert this line directly above `// @seam:time-imports`:

```ts
import { renderStackedArea } from './stacked-area.js';
```

3. In the same file, insert this line directly above `  // @seam:time-renderers`:

```ts
  'stacked-area': renderStackedArea,
```

4. Create `packages/render/src/charts/time/stacked-area.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['stacked-area'];
const svg = renderChart(fixture.spec).svg;

describe('stacked-area renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('stacks one area per series in series colors', () => {
    expect(markAttributes(svg, 'area', 'fill')).toEqual(LIGHT_PALETTE.categorical.slice(0, 3));
    expect(markTooltips(svg, 'area')).toEqual(['Solar', 'Wind', 'Gas']);
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/time/stacked-area.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/time/stacked-area.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/time/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `stacked-area` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `stacked-area` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "stacks one area per series in series colors")
- WHEN `renderChart` is called for `stacked-area` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "stacked-area conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T003`.
The last line must be `GATE PASS T003`. On `GATE FAIL T003 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/time/line.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T003` prints `GATE PASS T003`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T003: Render the Stacked area chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
