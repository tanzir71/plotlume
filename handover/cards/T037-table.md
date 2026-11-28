# T037: Render the Table chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T037 (build), phase 4 |
| Depends on | T036 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/numbers/table.ts`, `packages/render/src/charts/numbers/table.test.ts`

**Modify:** `packages/render/src/charts/numbers/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/numbers/kpi.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/numbers/kpi.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T037`):

1. `pnpm --filter @plotlume/render test src/charts/numbers/table.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `table conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/numbers/table.ts packages/render/src/charts/numbers/table.test.ts packages/render/src/charts/numbers/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `table` specs (exact values, with optional bars): the fixture passes conformance in light and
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
  table: t('Table', 'numbers', [], [], ['row'], 'Exact values, with optional bars'),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  table: fixture(
    'table',
    'Top accounts',
    'Largest accounts by annual value.',
    rows(
      ['account', 'region', 'seats', 'value'],
      [
        ['Northwind', 'EMEA', 420, 182000],
        ['Contoso', 'NA', 380, 171000],
        ['Fabrikam', 'NA', 310, 140000],
        ['Tailspin', 'APAC', 260, 118000],
        ['Litware', 'EMEA', 190, 87000],
        ['Adatum', 'LATAM', 150, 64000],
      ],
    ),
    { value: 'value' },
    { row: 6 },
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

// packages/render/src/kernel/data.ts
/** True when there is at least one non-null value and every non-null value is a number. */
export function isNumberColumn(values: readonly ScalarValue[]): boolean;

/** Display text of a cell: '' for null, String() otherwise. */
export function labelOf(value: ScalarValue): string;

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

export function cell(row: ScalarRow, key: string): ScalarValue;
```

## Current state

`packages/render/src/charts/numbers/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:numbers-imports
// ...
  // @seam:numbers-renderers
```

`packages/render/src/charts/numbers/table.ts` and `packages/render/src/charts/numbers/table.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/numbers/table.ts` with exactly this content:

```ts
import {
  el,
  finishChart,
  isNumberColumn,
  label,
  labelOf,
  layoutPlot,
  markGroup,
  measureText,
  numberAt,
  numbers,
  truncate,
  cell,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Table: every column, a header row and one row per data row; numbers right-aligned; optional value bars. */
export const renderTable: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const columns: string[] = [];
  for (const row of rows)
    for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  const numeric = columns.map((key) => isNumberColumn(rows.map((row) => cell(row, key))));
  const texts = rows.map((row) => columns.map((key) => fmt.label(cell(row, key))));
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const natural = columns.map(
    (key, c) =>
      Math.max(measureText(key, 12), ...texts.map((t) => measureText(t[c] ?? '', 12))) + 24,
  );
  const scale =
    plot.width /
    Math.max(
      1,
      natural.reduce((a, b) => a + b, 0),
    );
  const widths = natural.map((w) => w * scale);
  const lefts = widths.map((_, c) => plot.x + widths.slice(0, c).reduce((a, b) => a + b, 0));
  const rowHeight = Math.min(30, plot.height / (rows.length + 1));
  const valueKey = spec.encoding.value;
  const valueMax = valueKey === undefined ? 0 : Math.max(0, ...numbers(rows, valueKey));
  const cellText = (text: string, c: number, y: number, header: boolean): string => {
    const width = widths[c] ?? 0;
    const content = truncate(text, width - 16, 12);
    const right = numeric[c] ?? false;
    const x = right ? (lefts[c] ?? 0) + width - 8 : (lefts[c] ?? 0) + 8;
    return label(ctx, content, x, y, {
      size: 'label',
      tone: header ? 'secondary' : 'text',
      anchor: right ? 'end' : 'start',
      middle: true,
      ...(header ? { weight: 600 } : {}),
    });
  };
  const header = columns.map((key, c) => cellText(key, c, plot.y + rowHeight / 2, true));
  header.push(
    el('line', {
      x1: plot.x,
      y1: plot.y + rowHeight,
      x2: plot.x + plot.width,
      y2: plot.y + rowHeight,
      stroke: palette.axis,
      'stroke-width': 1,
    }),
  );
  const body = rows.map((row, r) => {
    const top = plot.y + rowHeight * (r + 1);
    const parts: string[] = [];
    if (valueKey !== undefined && valueMax > 0) {
      const c = columns.indexOf(valueKey);
      const value = numberAt(row, valueKey) ?? 0;
      const width = ((widths[c] ?? 0) - 16) * (Math.max(0, value) / valueMax);
      parts.push(
        el('rect', {
          x: (lefts[c] ?? 0) + (widths[c] ?? 0) - 8 - width,
          y: top + 5,
          width,
          height: rowHeight - 10,
          fill: palette.areaFill,
        }),
      );
    }
    columns.forEach((_, c) =>
      parts.push(cellText(texts[r]?.[c] ?? '', c, top + rowHeight / 2, false)),
    );
    parts.push(
      el('line', {
        x1: plot.x,
        y1: top + rowHeight,
        x2: plot.x + plot.width,
        y2: top + rowHeight,
        stroke: palette.grid,
        'stroke-width': 1,
      }),
    );
    return markGroup(
      'row',
      {},
      parts,
      columns.map((key) => `${key}: ${labelOf(cell(row, key))}`).join(', '),
    );
  });
  return finishChart(ctx, [layout.legend, ...header, ...body]);
};
```

2. In `packages/render/src/charts/numbers/index.ts`, insert this line directly above `// @seam:numbers-imports`:

```ts
import { renderTable } from './table.js';
```

3. In the same file, insert this line directly above `  // @seam:numbers-renderers`:

```ts
  table: renderTable,
```

4. Create `packages/render/src/charts/numbers/table.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['table'];
const svg = renderChart(fixture.spec).svg;

describe('table renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('renders a header and one row group per data row', () => {
    expect(svg).toContain('>account</text>');
    expect(markTooltips(svg, 'row')[0]).toBe(
      'account: Northwind, region: EMEA, seats: 420, value: 182000',
    );
    expect(svg).toContain('>182,000</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/numbers/table.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/numbers/table.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/numbers/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `table` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `table` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "renders a header and one row group per data row")
- WHEN `renderChart` is called for `table` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "table conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T037`.
The last line must be `GATE PASS T037`. On `GATE FAIL T037 <step>`, open the log the gate names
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

- `verify.ps1 -Card T037` prints `GATE PASS T037`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T037: Render the Table chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
