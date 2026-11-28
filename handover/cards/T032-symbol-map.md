# T032: Render the Symbol map chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T032 (build), phase 4 |
| Depends on | C3 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/maps/symbol-map.ts`, `packages/render/src/charts/maps/symbol-map.test.ts`

**Modify:** `packages/render/src/charts/maps/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/maps/choropleth.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/maps/choropleth.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T032`):

1. `pnpm --filter @plotlume/render test src/charts/maps/symbol-map.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `symbol-map conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/maps/symbol-map.ts packages/render/src/charts/maps/symbol-map.test.ts packages/render/src/charts/maps/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `symbol-map` specs (totals per region as circles): the fixture passes conformance in light and
dark, and the chart-specific test passes.

## Context

Module render-maps (`packages/render/src/charts/maps/`). The planner built the renderer kernel and the worked example
`choropleth.ts` in this family; earlier cards may have added other types to the same barrel. This card
adds one renderer file, its test and two lines in the family barrel. The registry already merges
the barrel, so the type is live once the entry is added. Checkpoint C4 reruns every
renderer test.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts (entry for this type)
  'symbol-map': t(
    'Symbol map',
    'maps',
    ['region', 'size'],
    ['size'],
    ['symbol'],
    'Totals per region as circles',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'symbol-map': fixture(
    'symbol-map',
    'Largest state economies',
    'GDP in trillions of dollars.',
    rows(
      ['state', 'gdp'],
      [
        ['CA', 3.9],
        ['TX', 2.6],
        ['NY', 2.2],
        ['FL', 1.6],
        ['IL', 1.1],
        ['PA', 1.0],
        ['OH', 0.9],
        ['GA', 0.8],
        ['WA', 0.8],
        ['NJ', 0.8],
      ],
    ),
    { region: 'state', size: 'gdp' },
    { symbol: 10 },
    { options: { geography: 'us-states' } },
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

// packages/render/src/kernel/data.ts
export function cell(row: ScalarRow, key: string): ScalarValue;

export function numberAt(row: ScalarRow, key: string): number | null;

/** Non-null numbers of a column, in row order. */
export function numbers(rows: readonly ScalarRow[], key: string): number[];

// packages/render/src/kernel/svg.ts
/** `<tag attrs/>` when there are no children, otherwise `<tag attrs>children</tag>`. */
export function el(
  tag: string,
  attributes: Attrs = {},
  children: string | readonly string[] = '',
): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

// packages/render/src/kernel/geo.ts
/** Fits the geography into `rect`, centered, keeping its aspect ratio (scale rounded down to 2 decimals). */
export function fitGeography(geography: Geography, rect: Rect): GeoFit;

export interface GeoFit {
  /** Uniform scale from geography units to pixels. */
  readonly scale: number;
  readonly translateX: number;
  readonly translateY: number;
  /** Value for a `<g transform>` holding the shape paths. */
  readonly transform: string;
  /** Geography coordinates to pixels. */
  project(x: number, y: number): Point;
}

export function getGeography(id: GeographyId): Geography;

export interface Geography {
  readonly id: GeographyId;
  readonly width: number;
  readonly height: number;
  readonly shapes: readonly GeoShape[];
}

export interface GeoShape {
  /** Postal code for US states ('CA'), ISO alpha-3 for countries ('FRA'). */
  readonly id: string;
  readonly name: string;
  /** Lowercase values that match this shape: codes, names, numeric ids. */
  readonly codes: readonly string[];
  /** SVG path in geography coordinates (0..width, 0..height). */
  readonly d: string;
  /** Label point in geography coordinates. */
  readonly cx: number;
  readonly cy: number;
}

/** The shape whose codes contain the cell value (case-insensitive), or undefined. */
export function matchRegion(geography: Geography, value: ScalarValue): GeoShape | undefined;

// packages/render/src/kernel/scales.ts
/** Square-root scale for circle radii: 0 → range[0], the largest value → range[1]. */
export function sqrtScale(values: readonly number[], range: Range): (value: number) => number;
```

## Current state

`packages/render/src/charts/maps/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:maps-imports
// ...
  // @seam:maps-renderers
```

`packages/render/src/charts/maps/symbol-map.ts` and `packages/render/src/charts/maps/symbol-map.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/maps/symbol-map.ts` with exactly this content:

```ts
import {
  cell,
  el,
  finishChart,
  fitGeography,
  getGeography,
  layoutPlot,
  mark,
  matchRegion,
  numberAt,
  numbers,
  sqrtScale,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Symbol map: base map in a neutral fill, one circle per matched row sized by the size column. */
export const renderSymbolMap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const regionKey = spec.encoding.region!;
  const sizeKey = spec.encoding.size!;
  const geography = getGeography(spec.options?.geography ?? 'us-states');
  const layout = layoutPlot(ctx, []);
  const fit = fitGeography(geography, layout.plot);
  const base = geography.shapes.map((shape) =>
    el('path', {
      d: shape.d,
      fill: palette.muted,
      stroke: palette.background,
      'stroke-width': 0.75,
      'vector-effect': 'non-scaling-stroke',
    }),
  );
  const maxRadius = Math.min(30, Math.min(layout.plot.width, layout.plot.height) / 12);
  const radius = sqrtScale(numbers(rows, sizeKey), [2, maxRadius]);
  const symbols = rows
    .map((row, index) => ({
      shape: matchRegion(geography, cell(row, regionKey)),
      size: numberAt(row, sizeKey),
      index,
    }))
    .filter((item) => item.shape !== undefined && item.size !== null)
    .sort((a, b) => (b.size ?? 0) - (a.size ?? 0) || a.index - b.index)
    .map((item) => {
      const [cx, cy] = fit.project(item.shape!.cx, item.shape!.cy);
      return mark(
        'symbol',
        'circle',
        {
          cx,
          cy,
          r: radius(item.size!),
          fill: palette.categorical[0],
          stroke: palette.background,
          'stroke-width': 1,
        },
        `${item.shape!.name}: ${fmt.value(item.size!)}`,
      );
    });
  return finishChart(ctx, [layout.legend, el('g', { transform: fit.transform }, base), ...symbols]);
};
```

2. In `packages/render/src/charts/maps/index.ts`, insert this line directly above `// @seam:maps-imports`:

```ts
import { renderSymbolMap } from './symbol-map.js';
```

3. In the same file, insert this line directly above `  // @seam:maps-renderers`:

```ts
  'symbol-map': renderSymbolMap,
```

4. Create `packages/render/src/charts/maps/symbol-map.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['symbol-map'];
const svg = renderChart(fixture.spec).svg;

describe('symbol-map renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('sizes circles by value, largest first', () => {
    expect(markTooltips(svg, 'symbol')[0]).toBe('California: 3.9');
    const radii = markAttributes(svg, 'symbol', 'r').map(Number);
    expect(radii[0]).toBeGreaterThan(radii[9]!);
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/maps/symbol-map.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/maps/symbol-map.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/maps/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `symbol-map` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `symbol-map` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "sizes circles by value, largest first")
- WHEN `renderChart` is called for `symbol-map` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "symbol-map conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T032`.
The last line must be `GATE PASS T032`. On `GATE FAIL T032 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit the kernel (`packages/render/src/kernel/*`), `registry.ts`, `render.ts` or the
  worked example `packages/render/src/charts/maps/choropleth.ts`.
- Do not rewrite or "improve" the given code. If a gate fails, change only what the error names.
- Do not write color literals; use `ctx.palette` fields and the kernel color helpers.
- Do not import another chart file.

## Done when

- `verify.ps1 -Card T032` prints `GATE PASS T032`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T032: Render the Symbol map chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
