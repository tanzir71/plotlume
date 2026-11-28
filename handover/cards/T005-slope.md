# T005: Render the Slope chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T005 (build), phase 1 |
| Depends on | T004 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/time/slope.ts`, `packages/render/src/charts/time/slope.test.ts`

**Modify:** `packages/render/src/charts/time/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/time/line.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/time/line.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T005`):

1. `pnpm --filter @plotlume/render test src/charts/time/slope.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `slope conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/time/slope.ts packages/render/src/charts/time/slope.test.ts packages/render/src/charts/time/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `slope` specs (change between two moments per item): the fixture passes conformance in light and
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
  slope: t(
    'Slope',
    'time',
    ['label', 'series'],
    ['series'],
    ['line', 'dot'],
    'Change between two moments per item',
    { min: 2, max: 2 },
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  slope: fixture(
    'slope',
    'Broadband access, 2015 to 2025',
    'Share of households with broadband, percent.',
    rows(
      ['country', 'y2015', 'y2025'],
      [
        ['Chile', 48, 81],
        ['Kenya', 12, 44],
        ['Poland', 64, 89],
        ['Vietnam', 35, 76],
        ['Peru', 22, 58],
      ],
    ),
    {
      label: 'country',
      series: [
        { key: 'y2015', label: '2015' },
        { key: 'y2025', label: '2025' },
      ],
    },
    { line: 5, dot: 10 },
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

/** `palette.positive` for values >= 0, `palette.negative` below 0. */
export function signColor(palette: ChartPalette, value: number): string;

// packages/render/src/kernel/data.ts
export function labelAt(row: ScalarRow, key: string): string;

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
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;
```

## Current state

`packages/render/src/charts/time/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:time-imports
// ...
  // @seam:time-renderers
```

`packages/render/src/charts/time/slope.ts` and `packages/render/src/charts/time/slope.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/time/slope.ts` with exactly this content:

```ts
import {
  categoryColor,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  linearScale,
  mark,
  measureText,
  numberAt,
  numbers,
  signColor,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Slope: one line per label from the first series (left) to the second series (right). */
export const renderSlope: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const labelKey = spec.encoding.label!;
  const [start, end] = spec.encoding.series!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const items = rows
    .map((row, i) => ({
      name: labelAt(row, labelKey),
      a: numberAt(row, start!.key),
      b: numberAt(row, end!.key),
      i,
    }))
    .filter(
      (item): item is { name: string; a: number; b: number; i: number } =>
        item.a !== null && item.b !== null,
    );
  const leftText = items.map((item) => `${item.name} ${fmt.value(item.a)}`);
  const rightText = items.map((item) => `${fmt.value(item.b)} ${item.name}`);
  const leftWidth = Math.max(0, ...leftText.map((text) => measureText(text, 12))) + 12;
  const rightWidth = Math.max(0, ...rightText.map((text) => measureText(text, 12))) + 12;
  const x0 = plot.x + leftWidth;
  const x1 = plot.x + plot.width - rightWidth;
  const top = plot.y + 24;
  const bottom = plot.y + plot.height - 8;
  const y = linearScale([...numbers(rows, start!.key), ...numbers(rows, end!.key)], [bottom, top], {
    nice: false,
  });
  const parts: string[] = [
    label(ctx, start!.label, x0, plot.y + 10, { size: 'label', tone: 'text', anchor: 'middle' }),
    label(ctx, end!.label, x1, plot.y + 10, { size: 'label', tone: 'text', anchor: 'middle' }),
  ];
  items.forEach((item, n) => {
    const color = spec.highlight
      ? categoryColor(spec, palette, item.name, item.i)
      : signColor(palette, item.b - item.a);
    const ya = y.map(item.a);
    const yb = y.map(item.b);
    parts.push(
      mark(
        'line',
        'line',
        { x1: x0, y1: ya, x2: x1, y2: yb, stroke: color, 'stroke-width': 2 },
        `${item.name}: ${fmt.value(item.a)} to ${fmt.value(item.b)}`,
      ),
      mark('dot', 'circle', { cx: x0, cy: ya, r: 4, fill: color }),
      mark('dot', 'circle', { cx: x1, cy: yb, r: 4, fill: color }),
      label(ctx, leftText[n] ?? '', x0 - 10, ya, { size: 'label', anchor: 'end', middle: true }),
      label(ctx, rightText[n] ?? '', x1 + 10, yb, { size: 'label', middle: true }),
    );
  });
  return finishChart(ctx, [layout.legend, ...parts]);
};
```

2. In `packages/render/src/charts/time/index.ts`, insert this line directly above `// @seam:time-imports`:

```ts
import { renderSlope } from './slope.js';
```

3. In the same file, insert this line directly above `  // @seam:time-renderers`:

```ts
  slope: renderSlope,
```

4. Create `packages/render/src/charts/time/slope.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['slope'];
const svg = renderChart(fixture.spec).svg;

describe('slope renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('connects the two values per label and colors rising lines positive', () => {
    expect(markTooltips(svg, 'line')[0]).toBe('Chile: 48 to 81');
    expect(new Set(markAttributes(svg, 'line', 'stroke'))).toEqual(
      new Set([LIGHT_PALETTE.positive]),
    );
    expect(svg).toContain('>Chile 48</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/time/slope.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/time/slope.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/time/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `slope` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `slope` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "connects the two values per label and colors rising lines positive")
- WHEN `renderChart` is called for `slope` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "slope conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T005`.
The last line must be `GATE PASS T005`. On `GATE FAIL T005 <step>`, open the log the gate names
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

- `verify.ps1 -Card T005` prints `GATE PASS T005`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T005: Render the Slope chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
