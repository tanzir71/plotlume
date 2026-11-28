# C1: Phase 1 checkpoint: time and compare charts render and conform

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C1 (checkpoint), phase 1 |
| Depends on | T016 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2, R13 |

**Create:** none

**Modify:** `packages/render/src/charts/compare/bar.test.ts`, `packages/render/src/charts/compare/bar.ts`, `packages/render/src/charts/compare/diverging-bar.test.ts`, `packages/render/src/charts/compare/diverging-bar.ts`, `packages/render/src/charts/compare/dot-plot.test.ts`, `packages/render/src/charts/compare/dot-plot.ts`, `packages/render/src/charts/compare/dumbbell.test.ts`, `packages/render/src/charts/compare/dumbbell.ts`, `packages/render/src/charts/compare/grouped-column.test.ts`, `packages/render/src/charts/compare/grouped-column.ts`, `packages/render/src/charts/compare/index.ts`, `packages/render/src/charts/compare/lollipop.test.ts`, `packages/render/src/charts/compare/lollipop.ts`, `packages/render/src/charts/compare/stacked-bar-100.test.ts`, `packages/render/src/charts/compare/stacked-bar-100.ts`, `packages/render/src/charts/compare/stacked-column.test.ts`, `packages/render/src/charts/compare/stacked-column.ts`, `packages/render/src/charts/time/area.test.ts`, `packages/render/src/charts/time/area.ts`, `packages/render/src/charts/time/bump.test.ts`, `packages/render/src/charts/time/bump.ts`, `packages/render/src/charts/time/column-line.test.ts`, `packages/render/src/charts/time/column-line.ts`, `packages/render/src/charts/time/index.ts`, `packages/render/src/charts/time/multi-line.test.ts`, `packages/render/src/charts/time/multi-line.ts`, `packages/render/src/charts/time/slope.test.ts`, `packages/render/src/charts/time/slope.ts`, `packages/render/src/charts/time/small-multiples.test.ts`, `packages/render/src/charts/time/small-multiples.ts`, `packages/render/src/charts/time/stacked-area.test.ts`, `packages/render/src/charts/time/stacked-area.ts`, `packages/render/src/charts/time/step-line.test.ts`, `packages/render/src/charts/time/step-line.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C1`):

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
| T001 | Render the Multi-line chart |
| T002 | Render the Area chart |
| T003 | Render the Stacked area chart |
| T004 | Render the Step line chart |
| T005 | Render the Slope chart |
| T006 | Render the Bump chart |
| T007 | Render the Small multiples chart |
| T008 | Render the Column + line chart |
| T009 | Render the Bar chart |
| T010 | Render the Grouped column chart |
| T011 | Render the Stacked column chart |
| T012 | Render the 100% stacked bar chart |
| T013 | Render the Diverging bar chart |
| T014 | Render the Dot plot chart |
| T015 | Render the Lollipop chart |
| T016 | Render the Dumbbell chart |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C1`.
The last line must be `GATE PASS C1`.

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

- `verify.ps1 -Card C1` prints `GATE PASS C1`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C1: Phase 1 checkpoint: time and compare charts render and conform
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
