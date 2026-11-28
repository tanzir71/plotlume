# T043: Upgrade stored v1 specs to chart spec v2

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T043 (build), phase 5 |
| Depends on | T042 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R5 |

**Create:** `packages/render/src/upgrade.ts`, `packages/render/src/upgrade.test.ts`

**Modify:** none

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/render.ts`, `packages/contracts/src/fixtures-v2.ts`, `packages/contracts/src/chart-spec.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T043`):

1. `pnpm --filter @plotlume/render test src/upgrade.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/upgrade.ts packages/render/src/upgrade.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`upgradeSpecV1(spec)` maps each of the 9 v1 chart types to the closest valid v2 spec, keeping axis, legend, format and theme options and dropping series colors.

## Context

Module render-exports. This card adds one adapter function and its test in `packages/render/src/`; seam S001 re-exports it from the package entry.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** Signature of `upgradeSpecV1` in `@plotlume/render`. */
export type UpgradeSpecV1 = (spec: ChartSpecV1) => ChartSpecV2;
```

## Current state

`packages/render/src/upgrade.ts` does not exist yet.

## Steps

1. Create `packages/render/src/upgrade.ts` with exactly this content:

```ts
import type { ChartSpecV1 } from '@plotlume/contracts/chart-spec';
import type { UpgradeSpecV1 } from '@plotlume/contracts/render-api';
import type { ChartSpecV2, EncodingV2 } from '@plotlume/contracts/spec-v2';

/** Maps a stored v1 spec to the closest v2 chart type. Series colors are dropped; at most 6 series are kept. */
export const upgradeSpecV1: UpgradeSpecV1 = (spec: ChartSpecV1): ChartSpecV2 => {
  let type: ChartSpecV2['type'];
  let encoding: EncodingV2;
  switch (spec.type) {
    case 'kpi':
      type = 'kpi';
      encoding = { value: spec.valueKey };
      break;
    case 'table':
      type = 'table';
      encoding = {};
      break;
    case 'pie':
    case 'donut':
      type = spec.type;
      encoding = { category: spec.categoryKey, value: spec.valueKey };
      break;
    case 'scatter':
      type = 'scatter';
      encoding = { x: spec.xKey, y: spec.series[0]!.key };
      break;
    default: {
      const series = spec.series.slice(0, 6).map(({ key, label }) => ({ key, label }));
      const single = series.length === 1;
      if (spec.type === 'line') {
        type = single ? 'line' : 'multi-line';
        encoding = { x: spec.xKey, series };
      } else if (spec.type === 'area') {
        type = single ? 'area' : 'stacked-area';
        encoding = { x: spec.xKey, series };
      } else if (single) {
        type = 'column';
        encoding = { category: spec.xKey, value: series[0]!.key };
      } else {
        type = spec.type === 'stacked-bar' ? 'stacked-column' : 'grouped-column';
        encoding = { category: spec.xKey, series };
      }
    }
  }
  const upgraded: ChartSpecV2 = {
    version: '2',
    type,
    title: spec.title,
    description: spec.description,
    data: spec.data,
    encoding,
  };
  return {
    ...upgraded,
    ...(spec.axis === undefined ? {} : { axis: spec.axis }),
    ...(spec.legend === undefined ? {} : { legend: spec.legend }),
    ...(spec.format === undefined ? {} : { format: spec.format }),
    ...(spec.theme === undefined ? {} : { theme: spec.theme }),
  };
};
```

2. Create `packages/render/src/upgrade.test.ts` with exactly this content:

```ts
import { chartSpecV1Schema, type ChartSpecV1 } from '@plotlume/contracts/chart-spec';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

import { upgradeSpecV1 } from './upgrade.js';

const data = [
  { month: '2025-01', a: 1, b: 2, label: 'x' },
  { month: '2025-02', a: 3, b: 4, label: 'y' },
];
const base = { version: '1' as const, title: 'T', description: 'D', data };
const v1 = (spec: Record<string, unknown>): ChartSpecV1 =>
  chartSpecV1Schema.parse({ ...base, ...spec });

describe('upgradeSpecV1', () => {
  it('maps every v1 type to a valid v2 spec', () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ type: 'kpi', valueKey: 'a' }, 'kpi'],
      [{ type: 'table' }, 'table'],
      [{ type: 'line', xKey: 'month', series: [{ key: 'a', label: 'A' }] }, 'line'],
      [
        {
          type: 'line',
          xKey: 'month',
          series: [
            { key: 'a', label: 'A' },
            { key: 'b', label: 'B' },
          ],
        },
        'multi-line',
      ],
      [{ type: 'area', xKey: 'month', series: [{ key: 'a', label: 'A' }] }, 'area'],
      [
        {
          type: 'area',
          xKey: 'month',
          series: [
            { key: 'a', label: 'A' },
            { key: 'b', label: 'B' },
          ],
        },
        'stacked-area',
      ],
      [{ type: 'bar', xKey: 'label', series: [{ key: 'a', label: 'A' }] }, 'column'],
      [
        {
          type: 'bar',
          xKey: 'label',
          series: [
            { key: 'a', label: 'A' },
            { key: 'b', label: 'B' },
          ],
        },
        'grouped-column',
      ],
      [
        {
          type: 'stacked-bar',
          xKey: 'label',
          series: [
            { key: 'a', label: 'A', stackId: 's' },
            { key: 'b', label: 'B', stackId: 's' },
          ],
        },
        'stacked-column',
      ],
      [{ type: 'pie', categoryKey: 'label', valueKey: 'a' }, 'pie'],
      [{ type: 'donut', categoryKey: 'label', valueKey: 'a' }, 'donut'],
      [{ type: 'scatter', xKey: 'a', series: [{ key: 'b', label: 'B' }] }, 'scatter'],
    ];
    for (const [input, type] of cases) {
      const upgraded = upgradeSpecV1(v1(input));
      expect(upgraded.type).toBe(type);
      expect(chartSpecV2Schema.safeParse(upgraded).success).toBe(true);
    }
  });

  it('keeps shared options and drops series colors', () => {
    const upgraded = upgradeSpecV1(
      v1({
        type: 'line',
        xKey: 'month',
        series: [{ key: 'a', label: 'A', color: '#ff0000' }],
        legend: { show: false, position: 'top' },
        format: { locale: 'de-DE' },
      }),
    );
    expect(upgraded.encoding).toEqual({ x: 'month', series: [{ key: 'a', label: 'A' }] });
    expect(upgraded.legend).toEqual({ show: false, position: 'top' });
    expect(upgraded.format).toEqual({ locale: 'de-DE' });
    expect(upgraded.title).toBe('T');
  });
});
```

3. Run `pnpm exec prettier --write packages/render/src/upgrade.ts`.

4. Run `pnpm exec prettier --write packages/render/src/upgrade.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the function under test is called as in "maps every v1 type to a valid v2 spec" THE SYSTEM SHALL return exactly what the test asserts. (test: "maps every v1 type to a valid v2 spec")
- WHEN the function under test is called as in "keeps shared options and drops series colors" THE SYSTEM SHALL return exactly what the test asserts. (test: "keeps shared options and drops series colors")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T043`.
The last line must be `GATE PASS T043`. On `GATE FAIL T043 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit `packages/render/src/index.ts`; seam S001 wires the export.

## Done when

- `verify.ps1 -Card T043` prints `GATE PASS T043`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T043: Upgrade stored v1 specs to chart spec v2
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
