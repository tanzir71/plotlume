# T040: Export a chart as Mermaid source

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T040 (build), phase 5 |
| Depends on | T039 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R4 |

**Create:** `packages/render/src/exports/mermaid.ts`, `packages/render/src/exports/mermaid.test.ts`

**Modify:** none

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/render.ts`, `packages/contracts/src/fixtures-v2.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T040`):

1. `pnpm --filter @plotlume/render test src/exports/mermaid.test.ts` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/exports/mermaid.ts packages/render/src/exports/mermaid.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`toMermaid(spec)` returns Mermaid `xychart-beta` source for line, multi-line, column and bar, `pie` source for pie and donut, and null for every other type.

## Context

Module render-exports (`packages/render/src/exports/`). All 46 renderers exist (phases 1-4). This card adds one export function and its test; seam S001 later re-exports it from the package entry. Inside this module, import `renderChart` from `../render.js` and helpers from `../kernel/index.js`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `toMermaid`: Mermaid source for line, multi-line, column, bar, pie and donut; null for other types. */
export type ToMermaid = (spec: unknown) => string | null;
```

Kernel helpers this card uses:

```ts
// packages/render/src/kernel/data.ts
export function labelAt(row: ScalarRow, key: string): string;

export function numberAt(row: ScalarRow, key: string): number | null;
```

## Current state

`packages/render/src/exports/` contains the export files of earlier cards. `packages/render/src/exports/mermaid.ts` does not exist yet.

## Steps

1. Create `packages/render/src/exports/mermaid.ts` with exactly this content:

```ts
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import type { ToMermaid } from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { RenderError } from '@plotlume/contracts/render-api';

import { labelAt, numberAt } from '../kernel/index.js';

function quote(text: string): string {
  return `"${text.replaceAll('"', "'")}"`;
}

function xyChart(
  spec: ChartSpecV2,
  xKey: string,
  keys: readonly string[],
  kind: 'line' | 'bar',
  horizontal: boolean,
): string {
  const labels = spec.data.map((row) => quote(labelAt(row, xKey)));
  const lines = [
    `xychart-beta${horizontal ? ' horizontal' : ''}`,
    `  title ${quote(spec.title)}`,
    `  x-axis [${labels.join(', ')}]`,
  ];
  for (const key of keys) {
    const values = spec.data.map((row) => String(numberAt(row, key) ?? 0));
    lines.push(`  ${kind} [${values.join(', ')}]`);
  }
  return `${lines.join('\n')}\n`;
}

/** Mermaid source for line, multi-line, column, bar, pie and donut specs; null for every other type. */
export const toMermaid: ToMermaid = (input: unknown) => {
  const parsed = chartSpecV2Schema.safeParse(input);
  if (!parsed.success) throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  const spec = parsed.data;
  const e = spec.encoding;
  switch (spec.type) {
    case 'line':
    case 'multi-line':
      return xyChart(
        spec,
        e.x!,
        e.series!.map((s) => s.key),
        'line',
        false,
      );
    case 'column':
      return xyChart(spec, e.category!, [e.value!], 'bar', false);
    case 'bar':
      return xyChart(spec, e.category!, [e.value!], 'bar', true);
    case 'pie':
    case 'donut': {
      const lines = [`pie title ${spec.title.replaceAll('\n', ' ')}`];
      for (const row of spec.data)
        lines.push(`  ${quote(labelAt(row, e.category!))} : ${numberAt(row, e.value!) ?? 0}`);
      return `${lines.join('\n')}\n`;
    }
    default:
      return null;
  }
};
```

2. Create `packages/render/src/exports/mermaid.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toMermaid } from './mermaid.js';

describe('toMermaid', () => {
  it('writes an xychart for column charts', () => {
    expect(toMermaid(FIXTURES_V2.column.spec)).toBe(
      'xychart-beta\n  title "Visits by channel"\n  x-axis ["Search", "Direct", "Social", "Email", "Referral"]\n  bar [48, 31, 22, 14, 9]\n',
    );
  });

  it('writes one line per series and a horizontal chart for bars', () => {
    const lines = toMermaid(FIXTURES_V2['multi-line'].spec)!;
    expect(lines.match(/^ {2}line \[/gm)).toHaveLength(3);
    expect(toMermaid(FIXTURES_V2.bar.spec)!.startsWith('xychart-beta horizontal\n')).toBe(true);
  });

  it('writes pie charts and returns null for unsupported types', () => {
    expect(toMermaid(FIXTURES_V2.pie.spec)).toBe(
      'pie title Traffic by device\n  "Mobile" : 61\n  "Desktop" : 31\n  "Tablet" : 6\n  "Other" : 2\n',
    );
    expect(toMermaid(FIXTURES_V2.sankey.spec)).toBeNull();
    expect(() => toMermaid({})).toThrow(RenderError);
  });
});
```

3. Run `pnpm exec prettier --write packages/render/src/exports/mermaid.ts`.

4. Run `pnpm exec prettier --write packages/render/src/exports/mermaid.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the function under test is called as in "writes an xychart for column charts" THE SYSTEM SHALL return exactly what the test asserts. (test: "writes an xychart for column charts")
- WHEN the function under test is called as in "writes one line per series and a horizontal chart for bars" THE SYSTEM SHALL return exactly what the test asserts. (test: "writes one line per series and a horizontal chart for bars")
- WHEN the function under test is called as in "writes pie charts and returns null for unsupported types" THE SYSTEM SHALL return exactly what the test asserts. (test: "writes pie charts and returns null for unsupported types")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T040`.
The last line must be `GATE PASS T040`. On `GATE FAIL T040 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit `packages/render/src/index.ts`; seam S001 wires the export.

## Done when

- `verify.ps1 -Card T040` prints `GATE PASS T040`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T040: Export a chart as Mermaid source
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
