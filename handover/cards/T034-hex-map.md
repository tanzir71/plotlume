# T034: Render the Hex map chart

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T034 (build), phase 4 |
| Depends on | T033 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2 |

**Create:** `packages/render/src/charts/maps/hex-map.ts`, `packages/render/src/charts/maps/hex-map.test.ts`

**Modify:** `packages/render/src/charts/maps/index.ts`

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/charts/maps/choropleth.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/render-conformance.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md, `packages/render/src/kernel/**`, `packages/render/src/registry.ts`, `packages/render/src/render.ts`, `packages/render/src/charts/maps/choropleth.ts`.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T034`):

1. `pnpm --filter @plotlume/render test src/charts/maps/hex-map.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render test src/conformance.test.ts --reporter=verbose` -> exit 0, output contains `hex-map conforms in light, dark and plot-only modes`
3. `pnpm --filter @plotlume/render typecheck` -> exit 0
4. `pnpm exec prettier --check packages/render/src/charts/maps/hex-map.ts packages/render/src/charts/maps/hex-map.test.ts packages/render/src/charts/maps/index.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`renderChart` draws `hex-map` specs (us states as hexagons): the fixture passes conformance in light and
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
  'hex-map': t(
    'Hex map',
    'maps',
    ['region', 'value'],
    ['value'],
    ['tile'],
    'US states as hexagons',
  ),
```

```ts
// packages/contracts/src/fixtures-v2.ts (the fixture the tests render; marks = exact mark counts)
  'hex-map': fixture(
    'hex-map',
    'Broadband coverage',
    'Households with fiber, percent.',
    rows(
      ['state', 'fiber'],
      [
        ['CA', 48],
        ['TX', 44],
        ['NY', 52],
        ['WA', 46],
        ['CO', 41],
        ['MA', 55],
        ['FL', 43],
        ['GA', 39],
        ['ND', 61],
        ['UT', 50],
        ['MS', 22],
        ['AK', 18],
      ],
    ),
    { region: 'state', value: 'fiber' },
    { tile: 51 },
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

// packages/render/src/kernel/svg.ts
/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string;

export type Attrs = Readonly<Record<string, AttrValue>>;

/** Rounds to 2 decimals and drops trailing zeros. Throws RangeError for NaN or Infinity. */
export function num(value: number): string;

// packages/render/src/kernel/geo.ts
/** The US tile for a postal code, state name or FIPS code, or undefined. */
export function matchTile(value: ScalarValue): UsTile | undefined;

export interface UsTile {
  readonly postal: string;
  readonly name: string;
  /** Grid column 0..10 and row 0..7. */
  readonly col: number;
  readonly row: number;
}

/** Tile grid positions (column, row) for the 50 states and DC, 51 entries. */
export const US_TILES: readonly UsTile[];

// packages/render/src/kernel/colors.ts
/** One of the five sequential steps for `value` within [min, max] (equal intervals). */
export function sequentialColor(
  palette: ChartPalette,
  value: number,
  domain: readonly [number, number],
): string;

/** Text color for a label drawn on top of `fill`: whichever of palette.text and palette.background contrasts more. */
export function textOn(palette: ChartPalette, fill: string): string;
```

## Current state

`packages/render/src/charts/maps/index.ts` contains these two anchor lines. Lines added by earlier cards sit directly above each
anchor; keep them.

```ts
// @seam:maps-imports
// ...
  // @seam:maps-renderers
```

`packages/render/src/charts/maps/hex-map.ts` and `packages/render/src/charts/maps/hex-map.test.ts` do not exist yet.

## Steps

1. Create `packages/render/src/charts/maps/hex-map.ts` with exactly this content:

```ts
import {
  cell,
  extent,
  finishChart,
  label,
  layoutPlot,
  mark,
  matchTile,
  num,
  numberAt,
  numbers,
  sequentialColor,
  textOn,
  US_TILES,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Hex map: every US state as a pointy-top hexagon; odd grid rows shift right by half a hexagon. */
export const renderHexMap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const regionKey = spec.encoding.region!;
  const valueKey = spec.encoding.value!;
  const domain = extent(numbers(rows, valueKey));
  const values = new Map<string, number>();
  for (const row of rows) {
    const tile = matchTile(cell(row, regionKey));
    const value = numberAt(row, valueKey);
    if (tile && value !== null) values.set(tile.postal, value);
  }
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  // Hex width w, height h = w * 2 / sqrt(3); rows step 0.75 h; 11.5 widths and 7 * 0.75 + 1 heights must fit.
  const width = Math.min(plot.width / 11.5, plot.height / ((7 * 0.75 + 1) * (2 / Math.sqrt(3))));
  const height = (width * 2) / Math.sqrt(3);
  const totalWidth = width * 11.5;
  const totalHeight = height * (7 * 0.75 + 1);
  const x0 = plot.x + (plot.width - totalWidth) / 2;
  const y0 = plot.y + (plot.height - totalHeight) / 2;
  const radius = (height / 2) * 0.94;
  const marks: string[] = [];
  for (const tile of US_TILES) {
    const value = values.get(tile.postal);
    const fill = value === undefined ? palette.muted : sequentialColor(palette, value, domain);
    const cx = x0 + width / 2 + tile.col * width + (tile.row % 2 === 1 ? width / 2 : 0);
    const cy = y0 + height / 2 + tile.row * height * 0.75;
    const points = [0, 1, 2, 3, 4, 5]
      .map((k) => {
        const angle = ((60 * k - 90) * Math.PI) / 180;
        return `${num(cx + radius * Math.cos(angle))},${num(cy + radius * Math.sin(angle))}`;
      })
      .join(' ');
    marks.push(
      mark(
        'tile',
        'polygon',
        { points, fill },
        `${tile.name}: ${value === undefined ? 'no data' : fmt.value(value)}`,
      ),
      label(ctx, tile.postal, cx, cy, {
        size: 'tick',
        fill: textOn(palette, fill),
        anchor: 'middle',
        middle: true,
      }),
    );
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
```

2. In `packages/render/src/charts/maps/index.ts`, insert this line directly above `// @seam:maps-imports`:

```ts
import { renderHexMap } from './hex-map.js';
```

3. In the same file, insert this line directly above `  // @seam:maps-renderers`:

```ts
  'hex-map': renderHexMap,
```

4. Create `packages/render/src/charts/maps/hex-map.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { LIGHT_PALETTE } from '@plotlume/contracts/palette';
import { checkChart, markAttributes, markTooltips } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { renderChart } from '../../index.js';

const fixture = FIXTURES_V2['hex-map'];
const svg = renderChart(fixture.spec).svg;

describe('hex-map renderer', () => {
  it('passes conformance in light and dark', () => {
    expect(checkChart(fixture, svg)).toEqual([]);
    const dark = renderChart(fixture.spec, { theme: 'dark', width: 480, height: 320 }).svg;
    expect(checkChart(fixture, dark, { theme: 'dark', width: 480, height: 320 })).toEqual([]);
  });

  it('draws every state as a hexagon', () => {
    const tooltips = markTooltips(svg, 'tile');
    expect(markAttributes(svg, 'tile', 'points')[0]?.split(' ')).toHaveLength(6);
    expect(markAttributes(svg, 'tile', 'fill')[tooltips.indexOf('North Dakota: 61')]).toBe(
      LIGHT_PALETTE.sequential[4],
    );
  });
});
```

5. Run `pnpm exec prettier --write packages/render/src/charts/maps/hex-map.ts`.

6. Run `pnpm exec prettier --write packages/render/src/charts/maps/hex-map.test.ts`.

7. Run `pnpm exec prettier --write packages/render/src/charts/maps/index.ts`.

8. Run the gate (see Verify).

## Acceptance criteria

- WHEN the `hex-map` fixture is rendered at 640 x 400 in light and 480 x 320 in dark THE SYSTEM SHALL produce SVG that passes `checkChart`. (test: "passes conformance in light and dark")
- WHEN the `hex-map` fixture is rendered THE SYSTEM SHALL meet the chart-specific check. (test: "draws every state as a hexagon")
- WHEN `renderChart` is called for `hex-map` in light, dark and plot-only modes THE SYSTEM SHALL conform and return identical output for identical input. (test: "hex-map conforms in light, dark and plot-only modes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T034`.
The last line must be `GATE PASS T034`. On `GATE FAIL T034 <step>`, open the log the gate names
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

- `verify.ps1 -Card T034` prints `GATE PASS T034`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T034: Render the Hex map chart
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
