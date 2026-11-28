# T025: Render the Bubble chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T025 (build), phase 3 |
| Depends on | C2 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/relationship/bubble.ts`, `packages/render/src/charts/relationship/bubble.test.ts`

**Modify:** `packages/render/src/charts/relationship/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/relationship/scatter.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/relationship/scatter.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T025`):

1. `pnpm --filter @plotlume/render test src/charts/relationship/bubble.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `bubble conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/relationship/bubble.ts packages/render/src/charts/relationship/bubble.test.ts packages/render/src/charts/relationship/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `bubble` specs (two measures plus size): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-relationship (`packages/render/src/charts/relationship/`). The planner built the renderer kernel and the worked example
`scatter.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C3 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  bubble: t(
    'Bubble',
    'relationship',
    ['x', 'y', 'size'],
    ['x', 'y', 'size'],
    ['dot'],
    'Two measures plus size',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  bubble: fixture(
    'bubble',
    'Markets by size',
    'Growth against margin, sized by revenue.',
    rows(
      ['market', 'growth', 'margin', 'revenue'],
      [
        ['US', 4, 18, 120],
        ['DE', 2, 14, 60],
        ['JP', 1, 12, 55],
        ['IN', 11, 9, 40],
        ['BR', 7, 11, 30],
        ['UK', 3, 15, 45],
        ['FR', 2, 13, 38],
        ['MX', 6, 10, 22],
        ['KR', 5, 16, 28],
        ['NG', 9, 7, 12],
      ],
    ),
    { x: 'growth', y: 'margin', size: 'revenue', label: 'market' },
    { dot: 10 },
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

// packages/render/src/kernel/colors.ts
/**
 * Color of a category, label, region or series. With `spec.highlight` set, listed labels get
 * `palette.focus` and all others `palette.muted`; without it, `seriesColor(palette, index)`.
 */
export function categoryColor(
  spec: ChartSpecV2,
  palette: ChartPalette,
  label: string,
  index: number,
): string;

/** Text color for a label drawn on top of `fill`: whichever of palette.text and palette.background contrasts more. */
export function textOn(palette: ChartPalette, fill: string): string;

// packages/render/src/kernel/data.ts
export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

// packages/render/src/kernel/scales.ts
/** Square-root scale for circle radii: 0 → range[0], the largest value → range[1]. */
export function sqrtScale(values: readonly number[], range: Range): (value: number) => number;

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

`packages/render/src/charts/relationship/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:relationship-imports
// ...
  // @seam:relationship-renderers
```

`packages/render/src/charts/relationship/bubble.ts` and `packages/render/src/charts/relationship/bubble.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/relationship/bubble.ts` with exactly this content:

```ts
import {
  categoryColor,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  sqrtScale,
  textOn,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Bubble: scatter with circle area proportional to the size column; largest drawn first. */
export const renderBubble: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const sizeKey = spec.encoding.size!;
  const labelKey = spec.encoding.label;
  const layout = layoutPlot(ctx, []);
  const maxRadius = Math.min(28, Math.min(layout.plot.width, layout.plot.height) / 10);
  const area = {
    x: layout.plot.x,
    y: layout.plot.y + maxRadius,
    width: layout.plot.width - maxRadius,
    height: layout.plot.height - maxRadius,
  };
  const frame = xyFrame(
    ctx,
    area,
    { kind: 'linear', values: numbers(rows, xKey) },
    { kind: 'linear', values: numbers(rows, yKey) },
  );
  const x = frame.xLinear();
  const y = frame.yLinear();
  const radius = sqrtScale(numbers(rows, sizeKey), [2, maxRadius]);
  const items = rows
    .map((row, index) => ({
      row,
      index,
      vx: numberAt(row, xKey),
      vy: numberAt(row, yKey),
      size: numberAt(row, sizeKey) ?? 0,
    }))
    .filter(
      (item): item is typeof item & { vx: number; vy: number } =>
        item.vx !== null && item.vy !== null,
    )
    .sort((a, b) => b.size - a.size || a.index - b.index);
  const marks: string[] = [];
  for (const item of items) {
    const name = labelKey === undefined ? '' : labelAt(item.row, labelKey);
    const fill = spec.highlight
      ? categoryColor(spec, palette, name, item.index)
      : palette.categorical[0]!;
    const r = radius(item.size);
    const cx = x.map(item.vx);
    const cy = y.map(item.vy);
    marks.push(
      mark(
        'dot',
        'circle',
        { cx, cy, r, fill, stroke: palette.background, 'stroke-width': 1.5 },
        `${name === '' ? '' : `${name}: `}${fmt.value(item.vx)}, ${fmt.value(item.vy)}, size ${fmt.value(item.size)}`,
      ),
    );
    if (name !== '' && r >= 14)
      marks.push(
        label(ctx, name, cx, cy, {
          size: 'tick',
          fill: textOn(palette, fill),
          anchor: 'middle',
          middle: true,
        }),
      );
  }
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
```

2. In `packages/render/src/charts/relationship/index.ts`, insert this line directly above `// @seam:relationship-imports`:

```ts
import { renderBubble } from './bubble.js';
```

3. In the same file, insert this line directly above `  // @seam:relationship-renderers`:

```ts
  bubble: renderBubble,
```

4. Create `packages/render/src/charts/relationship/bubble.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['bubble'];
const svg = renderChart(fixture.spec).svg;

describe('bubble renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws the largest bubble first so small ones stay visible', () => {
    const tooltips = markTooltips(svg, 'dot');
    expect(tooltips[0]?.startsWith('US:')).toBe(true);
    const radii = markAttributes(svg, 'dot', 'r').map(Number);
    expect(radii[0]).toBeGreaterThan(radii[radii.length - 1]!);
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/relationship/bubble.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/relationship/bubble.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/relationship/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `bubble` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `bubble` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "draws the largest bubble first so small ones stay visible")
- WHEN `renderChart` is called for `bubble` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "bubble conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T025`.
The last line must be `GATE PASS T025`. On `GATE FAIL T025 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/relationship/scatter.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T025` prints `GATE PASS T025`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T025: Render the Bubble chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
