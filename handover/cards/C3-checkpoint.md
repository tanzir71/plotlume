# C3: Phase 3 checkpoint: relationship and flow charts render and conform

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C3 (checkpoint), phase 3 |
| Depends on | T031 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2, R13 |

**Create:** none

**Modify:** `packages/render/src/charts/flow/funnel.test.ts`, `packages/render/src/charts/flow/funnel.ts`, `packages/render/src/charts/flow/gantt.test.ts`, `packages/render/src/charts/flow/gantt.ts`, `packages/render/src/charts/flow/index.ts`, `packages/render/src/charts/flow/sankey.test.ts`, `packages/render/src/charts/flow/sankey.ts`, `packages/render/src/charts/relationship/bubble.test.ts`, `packages/render/src/charts/relationship/bubble.ts`, `packages/render/src/charts/relationship/connected-scatter.test.ts`, `packages/render/src/charts/relationship/connected-scatter.ts`, `packages/render/src/charts/relationship/heatmap.test.ts`, `packages/render/src/charts/relationship/heatmap.ts`, `packages/render/src/charts/relationship/index.ts`, `packages/render/src/charts/relationship/scatter-trend.test.ts`, `packages/render/src/charts/relationship/scatter-trend.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C3`):

1. `pnpm --filter @plotlume/render test` -> exit 0, output does not contain ` failed`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
<!-- END GENERATED SCOPE -->

## Goal

Prove that every renderer built so far passes its own tests and the shared conformance test,
that the render package typechecks and that the repository is formatted.

## Phase summary

| Card | Delivered |
|---|---|
| T025 | Render the Bubble chart |
| T026 | Render the Connected scatter chart |
| T027 | Render the Heatmap chart |
| T028 | Render the Scatter + trend chart |
| T029 | Render the Sankey chart |
| T030 | Render the Funnel chart |
| T031 | Render the Gantt chart |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C3`.
The last line must be `GATE PASS C3`.

## Allowed fixes

If a gate fails, fix code only inside the files listed under Modify in the scope block
(the files this phase created or changed), and only to make an existing test pass as written.
If the fix needs any other file, a contract change, or a test change, STOP and write a BLOCKED
entry.

## Do NOT

- Do not add features, refactor, or change behaviour that already passes.
- Do not edit, skip or delete tests.
- Do not edit contract files, the kernel, package manifests or lockfiles.

## Done when

- `verify.ps1 -Card C3` prints `GATE PASS C3`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C3: Phase 3 checkpoint: relationship and flow charts render and conform
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
