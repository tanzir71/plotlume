# T035: Render the KPI + sparkline chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T035 (build), phase 4 |
| Depends on | T034 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/numbers/kpi-sparkline.ts`, `packages/render/src/charts/numbers/kpi-sparkline.test.ts`

**Modify:** `packages/render/src/charts/numbers/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/numbers/kpi.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/numbers/kpi.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T035`):

1. `pnpm --filter @plotlume/render test src/charts/numbers/kpi-sparkline.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `kpi-sparkline conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/numbers/kpi-sparkline.ts packages/render/src/charts/numbers/kpi-sparkline.test.ts packages/render/src/charts/numbers/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `kpi-sparkline` specs (a headline number and its trend): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-numbers (`packages/render/src/charts/numbers/`). The planner built the renderer kernel and the worked example
`kpi.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C4 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  'kpi-sparkline': t(
    'KPI + sparkline',
    'numbers',
    ['x', 'value'],
    ['value'],
    ['value', 'line'],
    'A headline number and its trend',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'kpi-sparkline': fixture(
    'kpi-sparkline',
    'Weekly active users',
    'Users active in the last seven days.',
    monthly({ users: [8200, 8600, 9100, 8900, 9700, 10400, 10900, 11600] }),
    { x: 'month', value: 'users' },
    { value: 1, line: 1 },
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

// packages/render/src/kernel/data.ts
export function cell(row: ScalarRow, key: string): ScalarValue;

export function numberAt(row: ScalarRow, key: string): number | null;

// packages/render/src/kernel/svg.ts
/** `<tag attrs/>` when there are no children, otherwise `<tag attrs>children</tag>`. */
export function el(
  tag: string,
  attributes: Attrs = {},
  children: string | readonly string[] = '',
): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

export function linePath(points: readonly Point[]): string;

/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

/** A data mark that is text, e.g. a KPI value: `<text data-pl-mark=kind ...>escaped content</text>`. */
export function markText(kind: MarkKind, content: string, attributes: Attrs): string;

export type Point = readonly [number, number];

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

/** Evenly spaced points; the first key sits at range[0], the last at range[1]. One key sits in the middle. */
export function pointScale(keys: readonly string[], range: Range): PointScale;

export interface PointScale {
  readonly kind: 'point';
  readonly keys: readonly string[];
  readonly range: Range;
  /** Distance between neighbouring points. */
  readonly step: number;
  /** Unknown keys map to the range start. */
  map(key: string): number;
}
```

## Current state

`packages/render/src/charts/numbers/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:numbers-imports
// ...
  // @seam:numbers-renderers
```

`packages/render/src/charts/numbers/kpi-sparkline.ts` and `packages/render/src/charts/numbers/kpi-sparkline.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/numbers/kpi-sparkline.ts` with exactly this content:

```ts
import {
  cell,
  el,
  finishChart,
  label,
  layoutPlot,
  linePath,
  linearScale,
  mark,
  markText,
  numberAt,
  pointScale,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** KPI + sparkline: the last value large, the change against the previous value, and the trend line below. */
export const renderKpiSparkline: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const valueKey = spec.encoding.value!;
  const series = rows
    .map((row, index) => ({ key: `${index}`, x: cell(row, xKey), value: numberAt(row, valueKey) }))
    .filter(
      (item): item is { key: string; x: (typeof item)['x']; value: number } => item.value !== null,
    );
  const current = series[series.length - 1]?.value ?? 0;
  const previous = series.length > 1 ? series[series.length - 2]!.value : null;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const parts = [
    markText('value', fmt.value(current), {
      x: plot.x,
      y: plot.y + 36,
      'font-size': 32,
      'font-weight': 600,
      fill: palette.text,
    }),
  ];
  if (previous !== null && previous !== 0) {
    const change = (current - previous) / Math.abs(previous);
    parts.push(
      label(
        ctx,
        `${change >= 0 ? '+' : ''}${fmt.percent(change)} vs previous`,
        plot.x,
        plot.y + 60,
        { size: 'label', fill: change >= 0 ? palette.positive : palette.negative },
      ),
    );
  }
  const top = plot.y + 80;
  const bottom = plot.y + plot.height - 4;
  const xs = pointScale(
    series.map((item) => item.key),
    [plot.x + 4, plot.x + plot.width - 4],
  );
  const ys = linearScale(
    series.map((item) => item.value),
    [bottom, Math.min(top, bottom - 10)],
    { nice: false },
  );
  const points: Point[] = series.map((item) => [xs.map(item.key), ys.map(item.value)]);
  parts.push(
    mark(
      'line',
      'path',
      {
        d: linePath(points),
        fill: 'none',
        stroke: palette.categorical[0],
        'stroke-width': 2,
        'stroke-linejoin': 'round',
      },
      spec.title,
    ),
  );
  const last = points[points.length - 1];
  if (last !== undefined)
    parts.push(el('circle', { cx: last[0], cy: last[1], r: 3.5, fill: palette.categorical[0] }));
  return finishChart(ctx, [layout.legend, ...parts]);
};
```

2. In `packages/render/src/charts/numbers/index.ts`, insert this line directly above `// @seam:numbers-imports`:

```ts
import { renderKpiSparkline } from './kpi-sparkline.js';
```

3. In the same file, insert this line directly above `  // @seam:numbers-renderers`:

```ts
  'kpi-sparkline': renderKpiSparkline,
```

4. Create `packages/render/src/charts/numbers/kpi-sparkline.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['kpi-sparkline'];
const svg = renderChart(fixture.spec).svg;

describe('kpi-sparkline renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('shows the last value, its change and the trend', () => {
    expect(svg).toContain('>11,600</text>');
    expect(svg).toContain('>+6.4% vs previous</text>');
    expect(markTooltips(svg, 'line')).toEqual(['Weekly active users']);
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/numbers/kpi-sparkline.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/numbers/kpi-sparkline.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/numbers/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `kpi-sparkline` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `kpi-sparkline` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "shows the last value, its change and the trend")
- WHEN `renderChart` is called for `kpi-sparkline` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "kpi-sparkline conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T035`.
The last line must be `GATE PASS T035`. On `GATE FAIL T035 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/numbers/kpi.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T035` prints `GATE PASS T035`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T035: Render the KPI + sparkline chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
