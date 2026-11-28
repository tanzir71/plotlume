# T019: Render the Waffle chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T019 (build), phase 2 |
| Depends on | T018 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/part/waffle.ts`, `packages/render/src/charts/part/waffle.test.ts`

**Modify:** `packages/render/src/charts/part/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/part/pie.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/part/pie.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T019`):

1. `pnpm --filter @plotlume/render test src/charts/part/waffle.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `waffle conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/part/waffle.ts packages/render/src/charts/part/waffle.test.ts packages/render/src/charts/part/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `waffle` specs (shares counted in 100 squares): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-part (`packages/render/src/charts/part/`). The planner built the renderer kernel and the worked example
`pie.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C2 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  waffle: t(
    'Waffle',
    'part',
    ['category', 'value'],
    ['value'],
    ['cell'],
    'Shares counted in 100 squares',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  waffle: fixture(
    'waffle',
    'How people commute',
    'Share of workers by mode.',
    rows(
      ['mode', 'share'],
      [
        ['Car', 64],
        ['Transit', 21],
        ['Walk or bike', 15],
      ],
    ),
    { category: 'mode', value: 'share' },
    { cell: 100 },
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

// packages/render/src/kernel/data.ts
export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

export function sum(values: readonly number[]): number;

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;
```

## Current state

`packages/render/src/charts/part/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:part-imports
// ...
  // @seam:part-renderers
```

`packages/render/src/charts/part/waffle.ts` and `packages/render/src/charts/part/waffle.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/part/waffle.ts` with exactly this content:

```ts
import {
  categoryColor,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  sum,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Waffle: a 10 x 10 grid; each category gets cells by largest-remainder rounding of its share. */
export const renderWaffle: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const items = rows.map((row, i) => ({
    label: labelAt(row, categoryKey),
    value: Math.max(0, numberAt(row, valueKey) ?? 0),
    color: categoryColor(spec, palette, labelAt(row, categoryKey), i),
  }));
  const total = sum(items.map((item) => item.value));
  const exact = items.map((item) => (total === 0 ? 0 : (item.value / total) * 100));
  const counts = exact.map((share) => Math.floor(share));
  const order = exact
    .map((share, i) => ({ rest: share - Math.floor(share), i }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  let missing = total === 0 ? 0 : 100 - counts.reduce((a, b) => a + b, 0);
  for (const { i } of order) {
    if (missing <= 0) break;
    counts[i] = (counts[i] ?? 0) + 1;
    missing--;
  }
  const legend = items.map((item, i) => ({
    label: `${item.label} ${fmt.percent((counts[i] ?? 0) / 100)}`,
    color: item.color,
    shape: 'square' as const,
  }));
  const layout = layoutPlot(ctx, legend);
  const plot = layout.plot;
  const size = Math.min(plot.width, plot.height) / 10;
  const x0 = plot.x + (plot.width - size * 10) / 2;
  const y0 = plot.y + (plot.height - size * 10) / 2;
  const owner: number[] = [];
  counts.forEach((count, i) => {
    for (let n = 0; n < count; n++) owner.push(i);
  });
  const marks: string[] = [];
  for (let cell = 0; cell < 100; cell++) {
    const index = owner[cell];
    const item = index === undefined ? undefined : items[index];
    marks.push(
      mark(
        'cell',
        'rect',
        {
          x: x0 + (cell % 10) * size + 1,
          y: y0 + Math.floor(cell / 10) * size + 1,
          width: size - 2,
          height: size - 2,
          rx: 1.5,
          fill: item?.color ?? palette.muted,
        },
        item?.label,
      ),
    );
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
```

2. In `packages/render/src/charts/part/index.ts`, insert this line directly above `// @seam:part-imports`:

```ts
import { renderWaffle } from './waffle.js';
```

3. In the same file, insert this line directly above `  // @seam:part-renderers`:

```ts
  waffle: renderWaffle,
```

4. Create `packages/render/src/charts/part/waffle.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['waffle'];
const svg = renderChart(fixture.spec).svg;

describe('waffle renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('splits 100 cells by share', () => {
    const fills = markAttributes(svg, 'cell', 'fill');
    expect(fills.filter((fill) => fill === LIGHT_PALETTE.categorical[0])).toHaveLength(64);
    expect(fills.filter((fill) => fill === LIGHT_PALETTE.categorical[1])).toHaveLength(21);
    expect(fills.filter((fill) => fill === LIGHT_PALETTE.categorical[2])).toHaveLength(15);
    expect(svg).toContain('>Car 64%</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/part/waffle.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/part/waffle.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/part/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `waffle` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `waffle` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "splits 100 cells by share")
- WHEN `renderChart` is called for `waffle` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "waffle conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T019`.
The last line must be `GATE PASS T019`. On `GATE FAIL T019 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/part/pie.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T019` prints `GATE PASS T019`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T019: Render the Waffle chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
