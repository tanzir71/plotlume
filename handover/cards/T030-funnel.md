# T030: Render the Funnel chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T030 (build), phase 3 |
| Depends on | T029 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/flow/funnel.ts`, `packages/render/src/charts/flow/funnel.test.ts`

**Modify:** `packages/render/src/charts/flow/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/flow/waterfall.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/flow/waterfall.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T030`):

1. `pnpm --filter @plotlume/render test src/charts/flow/funnel.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `funnel conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/flow/funnel.ts packages/render/src/charts/flow/funnel.test.ts packages/render/src/charts/flow/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `funnel` specs (drop-off between stages): the fixture passes conformance in light and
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
  funnel: t('Funnel', 'flow', ['category', 'value'], ['value'], ['bar'], 'Drop-off between stages'),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  funnel: fixture(
    'funnel',
    'Checkout funnel',
    'Sessions reaching each step.',
    rows(
      ['stage', 'sessions'],
      [
        ['Product page', 10000],
        ['Cart', 4200],
        ['Checkout', 2600],
        ['Payment', 1900],
        ['Order', 1500],
      ],
    ),
    { category: 'stage', value: 'sessions' },
    { bar: 5 },
    { options: { showValues: true } },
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

// packages/render/src/kernel/scales.ts
/** Bands with `padding`: the share of the step left empty between bands and at both ends. */
export function bandScale(keys: readonly string[], range: Range, padding = 0.24): BandScale;

export interface BandScale {
  readonly kind: 'band';
  readonly keys: readonly string[];
  readonly range: Range;
  /** Width of one band in pixels (always positive). */
  readonly bandwidth: number;
  /** Distance between the starts of two neighbouring bands (signed like the range). */
  readonly step: number;
  /** Pixel where the band starts (the lower pixel value). Unknown keys map to the range start. */
  start(key: string): number;
  /** Pixel at the center of the band. */
  center(key: string): number;
}

// packages/render/src/kernel/data.ts
export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;
```

## Current state

`packages/render/src/charts/flow/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:flow-imports
// ...
  // @seam:flow-renderers
```

`packages/render/src/charts/flow/funnel.ts` and `packages/render/src/charts/flow/funnel.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/flow/funnel.ts` with exactly this content:

```ts
import {
  bandScale,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  measureText,
  numberAt,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Funnel: one centered bar per stage, width proportional to the value; share of the first stage at the right. */
export const renderFunnel: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const stages = rows.map((row) => ({
    name: labelAt(row, categoryKey),
    value: Math.max(0, numberAt(row, valueKey) ?? 0),
  }));
  const first = stages[0]?.value ?? 0;
  const max = Math.max(1, ...stages.map((stage) => stage.value));
  const labelWidth = Math.max(0, ...stages.map((stage) => measureText(stage.name, 12))) + 14;
  const valueWidth = spec.options?.showValues ? 120 : 0;
  const barLeft = plot.x + labelWidth;
  const barWidth = Math.max(20, plot.width - labelWidth - valueWidth);
  const center = barLeft + barWidth / 2;
  const y = bandScale(
    stages.map((stage) => stage.name),
    [plot.y, plot.y + plot.height],
    0.18,
  );
  const marks: string[] = [];
  for (const stage of stages) {
    const width = (stage.value / max) * barWidth;
    const share = first === 0 ? 0 : stage.value / first;
    marks.push(
      label(ctx, stage.name, barLeft - 12, y.center(stage.name), {
        size: 'label',
        anchor: 'end',
        middle: true,
      }),
      mark(
        'bar',
        'rect',
        {
          x: center - width / 2,
          y: y.start(stage.name),
          width,
          height: y.bandwidth,
          fill: palette.categorical[0],
        },
        `${stage.name}: ${fmt.value(stage.value)} (${fmt.percent(share)})`,
      ),
    );
    if (spec.options?.showValues) {
      marks.push(
        label(
          ctx,
          `${fmt.value(stage.value)} · ${fmt.percent(share)}`,
          barLeft + barWidth + 12,
          y.center(stage.name),
          { size: 'label', tone: 'text', middle: true },
        ),
      );
    }
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
```

2. In `packages/render/src/charts/flow/index.ts`, insert this line directly above `// @seam:flow-imports`:

```ts
import { renderFunnel } from './funnel.js';
```

3. In the same file, insert this line directly above `  // @seam:flow-renderers`:

```ts
  funnel: renderFunnel,
```

4. Create `packages/render/src/charts/flow/funnel.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['funnel'];
const svg = renderChart(fixture.spec).svg;

describe('funnel renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('narrows bars by value and prints the share of the first stage', () => {
    const widths = markAttributes(svg, 'bar', 'width').map(Number);
    expect([...widths].sort((a, b) => b - a)).toEqual(widths);
    expect(svg).toContain('>10,000 · 100%</text>');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/flow/funnel.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/flow/funnel.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/flow/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `funnel` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `funnel` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "narrows bars by value and prints the share of the first stage")
- WHEN `renderChart` is called for `funnel` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "funnel conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T030`.
The last line must be `GATE PASS T030`. On `GATE FAIL T030 <step>`, open the log the gate names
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

- `verify.ps1 -Card T030` prints `GATE PASS T030`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T030: Render the Funnel chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
