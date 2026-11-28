# T041: Export a chart as canonical JSON

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T041 (build), phase 5 |
| Depends on | T040 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R4 |

**Create:** `packages/render/src/exports/json.ts`, `packages/render/src/exports/json.test.ts`

**Modify:** none

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/render.ts`, `packages/contracts/src/fixtures-v2.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T041`):

1. `pnpm --filter @plotlume/render test src/exports/json.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/exports/json.ts packages/render/src/exports/json.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`toCanonicalJson(spec)` returns the validated spec as JSON with sorted keys, two-space indent and a trailing newline, so specs diff cleanly in git.

## Context

Module render-exports (`packages/render/src/exports/`). All 46 renderers exist (phases 1-4). This card adds one export function and its test; seam S001 later re-exports it from the package entry. Inside this module, import `renderChart` from `../render.js` and helpers from `../kernel/index.js`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `toCanonicalJson`: the validated spec as JSON with object keys sorted, two-space indent, trailing newline. */
export type ToCanonicalJson = (spec: unknown) => string;
```

## Current state

`packages/render/src/exports/` contains the export files of earlier cards. `packages/render/src/exports/json.ts` does not exist yet.

## Steps

1. Create `packages/render/src/exports/json.ts` with exactly this content:

```ts
import { RenderError, type ToCanonicalJson } from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort())
      out[key] = sortKeys((value as Record<string, unknown>)[key]);
    return out;
  }
  return value;
}

/** The validated spec as JSON with object keys sorted, two-space indent and a trailing newline. */
export const toCanonicalJson: ToCanonicalJson = (input: unknown) => {
  const parsed = chartSpecV2Schema.safeParse(input);
  if (!parsed.success) throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  return `${JSON.stringify(sortKeys(parsed.data), null, 2)}\n`;
};
```

2. Create `packages/render/src/exports/json.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toCanonicalJson } from './json.js';

describe('toCanonicalJson', () => {
  it('sorts keys at every level and ends with a newline', () => {
    const json = toCanonicalJson(FIXTURES_V2.column.spec);
    expect(json.endsWith('}\n')).toBe(true);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual([
      'data',
      'description',
      'encoding',
      'options',
      'title',
      'type',
      'version',
    ]);
    expect(json).toContain('{\n      "channel": "Search",\n      "visits": 48\n    }');
  });

  it('is stable regardless of input key order and rejects invalid specs', () => {
    const { title, ...rest } = FIXTURES_V2.line.spec;
    expect(toCanonicalJson({ title, ...rest })).toBe(toCanonicalJson(FIXTURES_V2.line.spec));
    expect(() => toCanonicalJson({ version: '2' })).toThrow(RenderError);
  });
});
```

3. Run `pnpm exec prettier --write packages/render/src/exports/json.ts`.

4. Run `pnpm exec prettier --write packages/render/src/exports/json.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the function under test is called as in "sorts keys at every level and ends with a newline" THE SYSTEM SHALL return exactly what the test asserts. (test: "sorts keys at every level and ends with a newline")
- WHEN the function under test is called as in "is stable regardless of input key order and rejects invalid specs" THE SYSTEM SHALL return exactly what the test asserts. (test: "is stable regardless of input key order and rejects invalid specs")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T041`.
The last line must be `GATE PASS T041`. On `GATE FAIL T041 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit `packages/render/src/index.ts`; seam S001 wires the export.

## Done when

- `verify.ps1 -Card T041` prints `GATE PASS T041`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T041: Export a chart as canonical JSON
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
