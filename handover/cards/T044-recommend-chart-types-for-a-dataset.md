# T044: Recommend chart types for a dataset

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T044 (build), phase 5 |
| Depends on | T043 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R6 |

**Create:** `packages/render/src/recommend.ts`, `packages/render/src/recommend.test.ts`

**Modify:** none

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/render.ts`, `packages/contracts/src/fixtures-v2.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T044`):

1. `pnpm --filter @plotlume/render test src/recommend.test.ts` -> exit 0, output contains `Tests  4 passed (4)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/recommend.ts packages/render/src/recommend.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`recommendCharts(rows, limit)` returns ranked suggestions (type, encoding, reason) from the column roles in the data; each suggestion forms a valid v2 spec.

## Context

Module render-exports. This card adds one adapter function and its test in `packages/render/src/`; seam S001 re-exports it from the package entry.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
export interface ChartRecommendation {
  readonly type: ChartTypeV2;
  readonly encoding: EncodingV2;
  /** One sentence shown to the user, e.g. "Revenue over time". */
  readonly reason: string;
}

/** `recommendCharts`: ranked chart suggestions for a dataset; every suggestion forms a valid v2 spec. */
export type RecommendCharts = (rows: readonly ScalarRow[], limit?: number) => ChartRecommendation[];
```

## Current state

`packages/render/src/recommend.ts` does not exist yet.

## Steps

1. Create `packages/render/src/recommend.ts` with exactly this content:

```ts
import type { ScalarRow } from '@plotlume/contracts';
import type { ChartRecommendation, RecommendCharts } from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

import {
  cell,
  distinctLabels,
  getGeography,
  isDateColumn,
  isNumberColumn,
  matchRegion,
  numbers,
} from './kernel/index.js';

/**
 * Rule-based chart suggestions, most fitting first. Column roles: date columns, numeric columns and
 * text columns (everything else). Every suggestion is checked against chartSpecV2Schema.
 */
export const recommendCharts: RecommendCharts = (
  rows: readonly ScalarRow[],
  limit = 5,
): ChartRecommendation[] => {
  const columns: string[] = [];
  for (const row of rows)
    for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  const values = (key: string) => rows.map((row) => cell(row, key));
  const dates = columns.filter((key) => isDateColumn(values(key)));
  const nums = columns.filter((key) => !dates.includes(key) && isNumberColumn(values(key)));
  const texts = columns.filter((key) => !dates.includes(key) && !nums.includes(key));
  const series = (keys: readonly string[]) => keys.slice(0, 6).map((key) => ({ key, label: key }));
  const out: ChartRecommendation[] = [];
  const add = (
    type: ChartRecommendation['type'],
    encoding: ChartRecommendation['encoding'],
    reason: string,
  ): void => {
    if (out.some((item) => item.type === type)) return;
    const spec = {
      version: '2',
      type,
      title: 'Preview',
      description: 'Preview',
      data: rows,
      encoding,
    };
    if (chartSpecV2Schema.safeParse(spec).success) out.push({ type, encoding, reason });
  };
  const date = dates[0];
  const text = texts[0];
  const first = nums[0];
  if (date !== undefined && first !== undefined) {
    if (nums.length >= 2)
      add(
        'multi-line',
        { x: date, series: series(nums) },
        `${nums.slice(0, 6).join(', ')} over time`,
      );
    if (nums.length >= 2)
      add(
        'stacked-area',
        { x: date, series: series(nums) },
        `How ${nums.slice(0, 6).join(', ')} add up over time`,
      );
    add('line', { x: date, series: series([first]) }, `${first} over time`);
    add('area', { x: date, series: series([first]) }, `Volume of ${first} over time`);
  }
  if (text !== undefined && first !== undefined) {
    const regions = rows.filter(
      (row) => matchRegion(getGeography('us-states'), cell(row, text)) !== undefined,
    ).length;
    if (rows.length > 0 && regions / rows.length >= 0.8) {
      add('choropleth', { region: text, value: first }, `${first} by state`);
      add('tile-grid-map', { region: text, value: first }, `${first} by state at equal size`);
    }
    if (nums.length >= 2)
      add(
        'grouped-column',
        { category: text, series: series(nums) },
        `Compare ${nums.slice(0, 6).join(', ')} by ${text}`,
      );
    if (nums.length === 2)
      add(
        'dumbbell',
        { label: text, series: series(nums) },
        `Gap between ${nums[0]} and ${nums[1]} by ${text}`,
      );
    const all = numbers(rows, first);
    if (all.some((value) => value < 0))
      add('diverging-bar', { category: text, value: first }, `Gains and losses in ${first}`);
    if (distinctLabels(rows, text).length > 6)
      add('bar', { category: text, value: first }, `${first} ranked by ${text}`);
    add('column', { category: text, value: first }, `${first} by ${text}`);
    if (rows.length <= 6 && all.every((value) => value >= 0))
      add('donut', { category: text, value: first }, `Share of ${first} by ${text}`);
    if (rows.length >= 5 && all.every((value) => value >= 0))
      add('treemap', { category: text, value: first }, `Share of ${first} across ${text}`);
  }
  if (date === undefined && nums.length >= 2) {
    if (nums.length >= 3)
      add(
        'bubble',
        { x: nums[0]!, y: nums[1]!, size: nums[2]! },
        `${nums[0]} against ${nums[1]}, sized by ${nums[2]}`,
      );
    add('scatter', { x: nums[0]!, y: nums[1]! }, `${nums[0]} against ${nums[1]}`);
  }
  if (first !== undefined && rows.length === 1) add('kpi', { value: first }, `Headline ${first}`);
  if (first !== undefined && rows.length >= 10) {
    add('histogram', { value: first }, `How ${first} is spread`);
    if (rows.length <= 300) add('beeswarm', { value: first }, `Every ${first} value`);
  }
  add('table', {}, 'Exact values');
  return out.slice(0, Math.max(1, limit));
};
```

2. Create `packages/render/src/recommend.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

import { recommendCharts } from './recommend.js';

const types = (rows: Parameters<typeof recommendCharts>[0], limit?: number) =>
  recommendCharts(rows, limit).map((item) => item.type);

describe('recommendCharts', () => {
  it('suggests time charts first for dates with numbers', () => {
    expect(types(FIXTURES_V2['multi-line'].spec.data)).toEqual([
      'multi-line',
      'stacked-area',
      'line',
      'area',
      'table',
    ]);
  });

  it('suggests categorical charts for text with one number', () => {
    expect(types(FIXTURES_V2.column.spec.data)).toEqual(['column', 'donut', 'treemap', 'table']);
    expect(types(FIXTURES_V2['diverging-bar'].spec.data, 3)).toEqual([
      'diverging-bar',
      'bar',
      'column',
    ]);
  });

  it('suggests maps for US states and scatter for numbers only', () => {
    expect(types(FIXTURES_V2.choropleth.spec.data, 2)).toEqual(['choropleth', 'tile-grid-map']);
    expect(types(FIXTURES_V2.bubble.spec.data, 1)).toEqual(['grouped-column']);
    expect(
      types(
        [
          { a: 1, b: 2, c: 3 },
          { a: 2, b: 3, c: 1 },
        ],
        2,
      ),
    ).toEqual(['bubble', 'scatter']);
  });

  it('only returns suggestions that form valid specs, with a reason', () => {
    for (const fixture of Object.values(FIXTURES_V2)) {
      for (const item of recommendCharts(fixture.spec.data, 10)) {
        const spec = {
          version: '2',
          type: item.type,
          title: 'T',
          description: 'D',
          data: fixture.spec.data,
          encoding: item.encoding,
        };
        expect(chartSpecV2Schema.safeParse(spec).success).toBe(true);
        expect(item.reason.length).toBeGreaterThan(0);
      }
    }
  });
});
```

3. Run `pnpm exec prettier --write packages/render/src/recommend.ts`.

4. Run `pnpm exec prettier --write packages/render/src/recommend.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the function under test is called as in "suggests time charts first for dates with numbers" THE SYSTEM SHALL return exactly what the test asserts. (test: "suggests time charts first for dates with numbers")
- WHEN the function under test is called as in "suggests categorical charts for text with one number" THE SYSTEM SHALL return exactly what the test asserts. (test: "suggests categorical charts for text with one number")
- WHEN the function under test is called as in "suggests maps for US states and scatter for numbers only" THE SYSTEM SHALL return exactly what the test asserts. (test: "suggests maps for US states and scatter for numbers only")
- WHEN the function under test is called as in "only returns suggestions that form valid specs, with a reason" THE SYSTEM SHALL return exactly what the test asserts. (test: "only returns suggestions that form valid specs, with a reason")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T044`.
The last line must be `GATE PASS T044`. On `GATE FAIL T044 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit `packages/render/src/index.ts`; seam S001 wires the export.

## Done when

- `verify.ps1 -Card T044` prints `GATE PASS T044`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T044: Recommend chart types for a dataset
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
