# T038: Render the Calendar heatmap chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T038 (build), phase 4 |
| Depends on | T037 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/numbers/calendar-heatmap.ts`, `packages/render/src/charts/numbers/calendar-heatmap.test.ts`

**Modify:** `packages/render/src/charts/numbers/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/numbers/kpi.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/numbers/kpi.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T038`):

1. `pnpm --filter @plotlume/render test src/charts/numbers/calendar-heatmap.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `calendar-heatmap conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/numbers/calendar-heatmap.ts packages/render/src/charts/numbers/calendar-heatmap.test.ts packages/render/src/charts/numbers/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `calendar-heatmap` specs (daily activity over months): the fixture passes conformance in light and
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
  'calendar-heatmap': t(
    'Calendar heatmap',
    'numbers',
    ['date', 'value'],
    ['value'],
    ['cell'],
    'Daily activity over months',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'calendar-heatmap': fixture(
    'calendar-heatmap',
    'Daily commits',
    'Commits per day over twelve weeks.',
    Array.from({ length: 84 }, (_, i) => ({
      date: isoDay(Date.UTC(2025, 0, 6) + i * DAY_MS),
      commits: (i * 7) % 9,
    })),
    { date: 'date', value: 'commits' },
    { cell: 84 },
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

/** [min, max] of the values; [0, 1] when empty. */
export function extent(values: readonly number[]): [number, number];

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

/** UTC milliseconds for 'YYYY-MM', 'YYYY-MM-DD' or an ISO date-time string; otherwise null. */
export function parseDate(value: ScalarValue): number | null;

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

// packages/render/src/kernel/colors.ts
/** One of the five sequential steps for `value` within [min, max] (equal intervals). */
export function sequentialColor(
  palette: ChartPalette,
  value: number,
  domain: readonly [number, number],
): string;
```

## Current state

`packages/render/src/charts/numbers/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:numbers-imports
// ...
  // @seam:numbers-renderers
```

`packages/render/src/charts/numbers/calendar-heatmap.ts` and `packages/render/src/charts/numbers/calendar-heatmap.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/numbers/calendar-heatmap.ts` with exactly this content:

```ts
import {
  cell,
  extent,
  finishChart,
  label,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  parseDate,
  sequentialColor,
  type ChartRenderer,
} from '../../kernel/index.js';

const DAY = 86_400_000;
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

/** Calendar heatmap: one cell per day from the first to the last date, weeks as columns, Monday on top. */
export const renderCalendarHeatmap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const dateKey = spec.encoding.date!;
  const valueKey = spec.encoding.value!;
  const values = new Map<number, number>();
  for (const row of rows) {
    const ms = parseDate(cell(row, dateKey));
    const value = numberAt(row, valueKey);
    if (ms !== null && value !== null) values.set(Math.floor(ms / DAY) * DAY, value);
  }
  const days = [...values.keys()];
  const first = Math.min(...days);
  const last = Math.max(...days);
  const weekday = (ms: number): number => (new Date(ms).getUTCDay() + 6) % 7;
  const start = first - weekday(first) * DAY;
  const weeks = Math.floor((last - start) / DAY / 7) + 1;
  const domain = extent(numbers(rows, valueKey));
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const size = Math.min(26, (plot.width - 32) / weeks, (plot.height - 20) / 7);
  const x0 = plot.x + 32;
  const y0 = plot.y + 20;
  const parts: string[] = WEEKDAYS.map((name, d) =>
    name === ''
      ? ''
      : label(ctx, name, plot.x, y0 + d * size + size / 2, {
          size: 'tick',
          tone: 'muted',
          middle: true,
        }),
  );
  let lastMonth = -1;
  for (let ms = first; ms <= last; ms += DAY) {
    const week = Math.floor((ms - start) / DAY / 7);
    const value = values.get(ms);
    const date = new Date(ms);
    if (date.getUTCMonth() !== lastMonth && weekday(ms) === 0) {
      lastMonth = date.getUTCMonth();
      parts.push(
        label(ctx, fmt.date(ms, 'month'), x0 + week * size, plot.y + 10, {
          size: 'tick',
          tone: 'muted',
        }),
      );
    }
    parts.push(
      mark(
        'cell',
        'rect',
        {
          x: x0 + week * size + 1,
          y: y0 + weekday(ms) * size + 1,
          width: size - 2,
          height: size - 2,
          rx: 2,
          fill: value === undefined ? palette.muted : sequentialColor(palette, value, domain),
        },
        `${date.toISOString().slice(0, 10)}: ${value === undefined ? 'no data' : fmt.value(value)}`,
      ),
    );
  }
  return finishChart(ctx, [layout.legend, ...parts]);
};
```

2. In `packages/render/src/charts/numbers/index.ts`, insert this line directly above `// @seam:numbers-imports`:

```ts
import { renderCalendarHeatmap } from './calendar-heatmap.js';
```

3. In the same file, insert this line directly above `  // @seam:numbers-renderers`:

```ts
  'calendar-heatmap': renderCalendarHeatmap,
```

4. Create `packages/render/src/charts/numbers/calendar-heatmap.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['calendar-heatmap'];
const svg = renderChart(fixture.spec).svg;

describe('calendar-heatmap renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws one cell per day from the first to the last date', () => {
    const tooltips = markTooltips(svg, 'cell');
    expect(tooltips[0]).toBe('2025-01-06: 0');
    expect(tooltips[83]).toBe('2025-03-30: 5');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/numbers/calendar-heatmap.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/numbers/calendar-heatmap.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/numbers/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `calendar-heatmap` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `calendar-heatmap` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "draws one cell per day from the first to the last date")
- WHEN `renderChart` is called for `calendar-heatmap` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "calendar-heatmap conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T038`.
The last line must be `GATE PASS T038`. On `GATE FAIL T038 <step>`, open the log the gate names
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

- `verify.ps1 -Card T038` prints `GATE PASS T038`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T038: Render the Calendar heatmap chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
