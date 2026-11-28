# T008: Render the Column + line chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T008 (build), phase 1 |
| Depends on | T007 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/time/column-line.ts`, `packages/render/src/charts/time/column-line.test.ts`

**Modify:** `packages/render/src/charts/time/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/time/line.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/time/line.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T008`):

1. `pnpm --filter @plotlume/render test src/charts/time/column-line.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `column-line conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/time/column-line.ts packages/render/src/charts/time/column-line.test.ts packages/render/src/charts/time/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `column-line` specs (a total and a rate together): the fixture passes conformance in light and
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
  'column-line': t(
    'Column + line',
    'time',
    ['x', 'series'],
    ['series'],
    ['bar', 'line'],
    'A total and a rate together',
    { min: 2, max: 2 },
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'column-line': fixture(
    'column-line',
    'Orders and conversion',
    'Orders per month with conversion rate.',
    monthly({
      orders: [320, 340, 310, 390, 420, 460, 455, 480],
      conversion: [2.1, 2.3, 2.0, 2.6, 2.8, 3.0, 2.9, 3.1],
    }),
    {
      x: 'month',
      series: [
        { key: 'orders', label: 'Orders' },
        { key: 'conversion', label: 'Conversion %' },
      ],
    },
    { bar: 8, line: 1 },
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

/** A `<text>` element in the chart type scale. */
export function label(
  ctx: RenderContext,
  content: string,
  x: number,
  y: number,
  options: TextOptions = {},
): string;

export interface TextOptions {
  /** Default 'label'. */
  readonly size?: TextSize;
  /** Default 'secondary'. Ignored when `fill` is set. */
  readonly tone?: TextTone;
  readonly fill?: string;
  /** Default 'start'. */
  readonly anchor?: 'start' | 'middle' | 'end';
  /** Center the text vertically on `y` (adds dy="0.35em"). Default false: `y` is the baseline. */
  readonly middle?: boolean;
  /** Overrides the weight of `size`. */
  readonly weight?: number;
}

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

/** Approximate rendered width of `text` in px at font `size` (no DOM available). */
export function measureText(text: string, size: number): number;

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

// packages/render/src/kernel/data.ts
export function cell(row: ScalarRow, key: string): ScalarValue;

/** Display text of a cell: '' for null, String() otherwise. */
export function labelOf(value: ScalarValue): string;

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

// packages/render/src/kernel/scales.ts
export function linearScale(
  values: readonly number[],
  range: Range,
  options: LinearScaleOptions = {},
): LinearScale;

export interface LinearScale {
  readonly kind: 'linear';
  readonly domain: readonly [number, number];
  readonly range: Range;
  readonly ticks: readonly number[];
  map(value: number): number;
}

export interface LinearScaleOptions {
  /** Include 0 in the domain. Default false. */
  readonly zero?: boolean;
  /** Round the domain out to tick steps. Default true. */
  readonly nice?: boolean;
  /** Target number of ticks. Default 5. */
  readonly tickCount?: number;
  /** Fixed domain minimum (wins over zero and nice). */
  readonly min?: number;
  /** Fixed domain maximum (wins over zero and nice). */
  readonly max?: number;
}

// packages/render/src/kernel/svg.ts
export function linePath(points: readonly Point[]): string;

/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

export type Point = readonly [number, number];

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

`packages/render/src/charts/time/column-line.ts` and `packages/render/src/charts/time/column-line.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/time/column-line.ts` with exactly this content:

```ts
import {
  cell,
  finishChart,
  label,
  labelOf,
  layoutPlot,
  linearScale,
  linePath,
  mark,
  measureText,
  numberAt,
  numbers,
  seriesLegend,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Column + line: series 1 as columns on the left axis, series 2 as a line on its own right axis. */
export const renderColumnLine: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const [barSeries, lineSeries] = spec.encoding.series!;
  const colors = [palette.categorical[0]!, palette.categorical[1]!];
  const legend = seriesLegend([barSeries!], [colors[0]!], 'square').concat(
    seriesLegend([lineSeries!], [colors[1]!], 'line'),
  );
  const layout = layoutPlot(ctx, legend);
  const lineValues = numbers(rows, lineSeries!.key);
  const probe = linearScale(lineValues, [0, 1], { zero: true });
  const rightWidth = Math.max(...probe.ticks.map((tick) => measureText(fmt.tick(tick), 11))) + 10;
  const area = { ...layout.plot, width: layout.plot.width - rightWidth };
  const keys = rows.map((row) => labelOf(cell(row, xKey)));
  const frame = xyFrame(
    ctx,
    area,
    { kind: 'band', keys },
    { kind: 'linear', values: numbers(rows, barSeries!.key), zero: true },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const zero = frame.yZero();
  const right = linearScale(lineValues, [frame.plot.y + frame.plot.height, frame.plot.y], {
    zero: true,
  });
  const marks: string[] = [];
  const points: Point[] = [];
  rows.forEach((row, i) => {
    const key = keys[i] ?? '';
    const value = numberAt(row, barSeries!.key);
    if (value !== null) {
      const top = Math.min(zero, y.map(value));
      marks.push(
        mark(
          'bar',
          'rect',
          {
            x: x.start(key),
            y: top,
            width: x.bandwidth,
            height: Math.abs(y.map(value) - zero),
            fill: colors[0],
          },
          `${key}: ${fmt.value(value)}`,
        ),
      );
    }
    const rate = numberAt(row, lineSeries!.key);
    if (rate !== null) points.push([x.center(key), right.map(rate)]);
  });
  marks.push(
    mark(
      'line',
      'path',
      {
        d: linePath(points),
        fill: 'none',
        stroke: colors[1],
        'stroke-width': 2.5,
        'stroke-linejoin': 'round',
      },
      lineSeries!.label,
    ),
  );
  const rightAxis = right.ticks.map((tick) =>
    label(ctx, fmt.tick(tick), frame.plot.x + frame.plot.width + 8, right.map(tick), {
      size: 'tick',
      tone: 'muted',
      middle: true,
    }),
  );
  return finishChart(ctx, [
    layout.legend,
    frame.grid,
    ...marks,
    frame.axes,
    ...rightAxis,
    frame.overlays,
  ]);
};
```

2. In `packages/render/src/charts/time/index.ts`, insert this line directly above `// @seam:time-imports`:

```ts
import { renderColumnLine } from './column-line.js';
```

3. In the same file, insert this line directly above `  // @seam:time-renderers`:

```ts
  'column-line': renderColumnLine,
```

4. Create `packages/render/src/charts/time/column-line.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['column-line'];
const svg = renderChart(fixture.spec).svg;

describe('column-line renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws columns for the first series and a line on a right axis for the second', () => {
    expect(markTooltips(svg, 'bar')[0]).toBe('2025-01: 320');
    expect(markTooltips(svg, 'line')).toEqual(['Conversion %']);
    expect(svg).toContain('>3.5</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/time/column-line.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/time/column-line.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/time/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `column-line` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `column-line` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "draws columns for the first series and a line on a right axis for the second")
- WHEN `renderChart` is called for `column-line` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "column-line conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T008`.
The last line must be `GATE PASS T008`. On `GATE FAIL T008 <step>`, open the log the gate names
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

- `verify.ps1 -Card T008` prints `GATE PASS T008`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T008: Render the Column + line chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
