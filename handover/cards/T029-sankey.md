# T029: Render the Sankey chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T029 (build), phase 3 |
| Depends on | T028 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/flow/sankey.ts`, `packages/render/src/charts/flow/sankey.test.ts`

**Modify:** `packages/render/src/charts/flow/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/flow/waterfall.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/flow/waterfall.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T029`):

1. `pnpm --filter @plotlume/render test src/charts/flow/sankey.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `sankey conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/flow/sankey.ts packages/render/src/charts/flow/sankey.test.ts packages/render/src/charts/flow/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `sankey` specs (flows between stages): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-flow (`packages/render/src/charts/flow/`). The planner built the renderer kernel and the worked example
`waterfall.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C3 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  sankey: t(
    'Sankey',
    'flow',
    ['source', 'target', 'value'],
    ['value'],
    ['link', 'node'],
    'Flows between stages',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  sankey: fixture(
    'sankey',
    'Signup funnel flows',
    'Visitors moving through the funnel, thousands.',
    rows(
      ['from', 'to', 'amount'],
      [
        ['Visitors', 'Signup', 60],
        ['Visitors', 'Bounce', 40],
        ['Signup', 'Trial', 35],
        ['Signup', 'Churn', 25],
        ['Trial', 'Paid', 20],
        ['Trial', 'Churn', 15],
      ],
    ),
    { source: 'from', target: 'to', value: 'amount' },
    { link: 6, node: 6 },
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
export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

/** Rounds to 2 decimals and drops trailing zeros. Throws RangeError for NaN or Infinity. */
export function num(value: number): string;

// packages/render/src/kernel/layout.ts
/**
 * Sankey layout. Column = longest path from a source-only node. Node height ∝ max(in, out) flow,
 * nodes stacked top-down in first-seen order with `gap` px between them. Links keep input order.
 * Cycles are not supported: a link whose target is an ancestor of its source is dropped.
 */
export function sankeyLayout(
  links: readonly { source: string; target: string; value: number }[],
  rect: Rect,
  nodeWidth = 10,
  gap = 10,
): { nodes: SankeyNode[]; links: SankeyLink[] };

export interface SankeyNode {
  readonly name: string;
  readonly column: number;
  readonly value: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SankeyLink {
  readonly source: string;
  readonly target: string;
  readonly value: number;
  /** Ribbon edges: source side top/bottom and target side top/bottom (pixels). */
  readonly sy0: number;
  readonly sy1: number;
  readonly ty0: number;
  readonly ty1: number;
  readonly sx: number;
  readonly tx: number;
}
```

## Current state

`packages/render/src/charts/flow/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:flow-imports
// ...
  // @seam:flow-renderers
```

`packages/render/src/charts/flow/sankey.ts` and `packages/render/src/charts/flow/sankey.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/flow/sankey.ts` with exactly this content:

```ts
import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  num,
  numberAt,
  sankeyLayout,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Sankey: nodes in columns, ribbons from source to target with thickness proportional to value. */
export const renderSankey: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const sourceKey = spec.encoding.source!;
  const targetKey = spec.encoding.target!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const links = rows.map((row) => ({
    source: labelAt(row, sourceKey),
    target: labelAt(row, targetKey),
    value: numberAt(row, valueKey) ?? 0,
  }));
  const result = sankeyLayout(links, {
    x: plot.x,
    y: plot.y + 4,
    width: plot.width,
    height: plot.height - 8,
  });
  const lastColumn = Math.max(0, ...result.nodes.map((node) => node.column));
  const ribbons = result.links.map((link) => {
    const mx = (link.sx + link.tx) / 2;
    const d =
      `M${num(link.sx)} ${num(link.sy0)}C${num(mx)} ${num(link.sy0)} ${num(mx)} ${num(link.ty0)} ${num(link.tx)} ${num(link.ty0)}` +
      `L${num(link.tx)} ${num(link.ty1)}C${num(mx)} ${num(link.ty1)} ${num(mx)} ${num(link.sy1)} ${num(link.sx)} ${num(link.sy1)}Z`;
    return mark(
      'link',
      'path',
      { d, fill: palette.sequential[1] },
      `${link.source} → ${link.target}: ${fmt.value(link.value)}`,
    );
  });
  const nodes: string[] = [];
  for (const node of result.nodes) {
    nodes.push(
      mark(
        'node',
        'rect',
        {
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          fill: palette.categorical[0],
        },
        `${node.name}: ${fmt.value(node.value)}`,
      ),
    );
    const last = node.column === lastColumn;
    nodes.push(
      label(
        ctx,
        `${node.name} ${fmt.value(node.value)}`,
        last ? node.x - 6 : node.x + node.width + 6,
        node.y + node.height / 2,
        {
          size: 'label',
          tone: 'text',
          anchor: last ? 'end' : 'start',
          middle: true,
        },
      ),
    );
  }
  return finishChart(ctx, [layout.legend, ...ribbons, ...nodes]);
};
```

2. In `packages/render/src/charts/flow/index.ts`, insert this line directly above `// @seam:flow-imports`:

```ts
import { renderSankey } from './sankey.js';
```

3. In the same file, insert this line directly above `  // @seam:flow-renderers`:

```ts
  sankey: renderSankey,
```

4. Create `packages/render/src/charts/flow/sankey.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['sankey'];
const svg = renderChart(fixture.spec).svg;

describe('sankey renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws a ribbon per link and a node per name', () => {
    expect(markTooltips(svg, 'link')[0]).toBe('Visitors → Signup: 60');
    expect(markTooltips(svg, 'node')[0]).toBe('Visitors: 100');
    expect(svg).toContain('>Paid 20</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/flow/sankey.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/flow/sankey.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/flow/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `sankey` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `sankey` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "draws a ribbon per link and a node per name")
- WHEN `renderChart` is called for `sankey` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "sankey conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T029`.
The last line must be `GATE PASS T029`. On `GATE FAIL T029 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/flow/waterfall.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T029` prints `GATE PASS T029`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T029: Render the Sankey chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
