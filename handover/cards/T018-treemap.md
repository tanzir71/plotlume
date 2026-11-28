# T018: Render the Treemap chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T018 (build), phase 2 |
| Depends on | T017 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/part/treemap.ts`, `packages/render/src/charts/part/treemap.test.ts`

**Modify:** `packages/render/src/charts/part/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/part/pie.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/part/pie.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T018`):

1. `pnpm --filter @plotlume/render test src/charts/part/treemap.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `treemap conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/part/treemap.ts packages/render/src/charts/part/treemap.test.ts packages/render/src/charts/part/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `treemap` specs (many parts of a whole): the fixture passes conformance in light and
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
  treemap: t(
    'Treemap',
    'part',
    ['category', 'value'],
    ['value'],
    ['cell'],
    'Many parts of a whole',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  treemap: fixture(
    'treemap',
    'App storage by type',
    'Gigabytes used by file type.',
    rows(
      ['type', 'gb'],
      [
        ['Video', 48],
        ['Photos', 31],
        ['Backups', 22],
        ['Music', 12],
        ['Docs', 8],
        ['Mail', 5],
        ['Apps', 4],
        ['Other', 2],
      ],
    ),
    { category: 'type', value: 'gb' },
    { cell: 8 },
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

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** `text` shortened with "…" so it fits `maxWidth` at `size`. */
export function truncate(text: string, maxWidth: number, size: number): string;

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
export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

// packages/render/src/kernel/colors.ts
/** Series color by index, cycling through `palette.categorical`. */
export function seriesColor(palette: ChartPalette, index: number): string;

/** Text color for a label drawn on top of `fill`: whichever of palette.text and palette.background contrasts more. */
export function textOn(palette: ChartPalette, fill: string): string;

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

// packages/render/src/kernel/layout.ts
/**
 * Squarified treemap of positive `values` inside `rect`. Returns one rect per value, in input order.
 * Zero or negative values get an empty rect at the origin of `rect`.
 */
export function squarify(values: readonly number[], rect: Rect): Rect[];
```

## Current state

`packages/render/src/charts/part/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:part-imports
// ...
  // @seam:part-renderers
```

`packages/render/src/charts/part/treemap.ts` and `packages/render/src/charts/part/treemap.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/part/treemap.ts` with exactly this content:

```ts
import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  seriesColor,
  squarify,
  textOn,
  truncate,
  categoryColor,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Treemap: one squarified cell per row, area proportional to the value; label inside large cells. */
export const renderTreemap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const values = rows.map((row) => Math.max(0, numberAt(row, valueKey) ?? 0));
  const rects = squarify(values, layout.plot);
  const marks: string[] = [];
  rows.forEach((row, i) => {
    const rect = rects[i]!;
    const name = labelAt(row, categoryKey);
    const fill = spec.highlight ? categoryColor(spec, palette, name, i) : seriesColor(palette, i);
    marks.push(
      mark(
        'cell',
        'rect',
        {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          fill,
          stroke: palette.background,
          'stroke-width': 2,
        },
        `${name}: ${fmt.value(values[i] ?? 0)}`,
      ),
    );
    if (rect.width >= 56 && rect.height >= 34) {
      const color = textOn(palette, fill);
      marks.push(
        label(ctx, truncate(name, rect.width - 16, 12), rect.x + 8, rect.y + 18, {
          size: 'label',
          fill: color,
          weight: 600,
        }),
        label(ctx, fmt.value(values[i] ?? 0), rect.x + 8, rect.y + 34, {
          size: 'tick',
          fill: color,
        }),
      );
    }
  });
  return finishChart(ctx, [layout.legend, ...marks]);
};
```

2. In `packages/render/src/charts/part/index.ts`, insert this line directly above `// @seam:part-imports`:

```ts
import { renderTreemap } from './treemap.js';
```

3. In the same file, insert this line directly above `  // @seam:part-renderers`:

```ts
  treemap: renderTreemap,
```

4. Create `packages/render/src/charts/part/treemap.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['treemap'];
const svg = renderChart(fixture.spec).svg;

describe('treemap renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('gives the largest value the largest cell', () => {
    const areas = markAttributes(svg, 'cell', 'width').map(
      (w, i) => Number(w) * Number(markAttributes(svg, 'cell', 'height')[i]),
    );
    expect(Math.max(...areas)).toBe(areas[0]);
    expect(svg).toContain('>Video</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/part/treemap.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/part/treemap.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/part/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `treemap` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `treemap` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "gives the largest value the largest cell")
- WHEN `renderChart` is called for `treemap` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "treemap conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T018`.
The last line must be `GATE PASS T018`. On `GATE FAIL T018 <step>`, open the log the gate names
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

- `verify.ps1 -Card T018` prints `GATE PASS T018`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T018: Render the Treemap chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
