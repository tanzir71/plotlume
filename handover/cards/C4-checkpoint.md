# C4: Phase 4 checkpoint: maps and number charts render and conform

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C4 (checkpoint), phase 4 |
| Depends on | T038 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2, R13 |

**Create:** none

**Modify:** `packages/render/src/charts/maps/hex-map.test.ts`, `packages/render/src/charts/maps/hex-map.ts`, `packages/render/src/charts/maps/index.ts`, `packages/render/src/charts/maps/symbol-map.test.ts`, `packages/render/src/charts/maps/symbol-map.ts`, `packages/render/src/charts/maps/tile-grid-map.test.ts`, `packages/render/src/charts/maps/tile-grid-map.ts`, `packages/render/src/charts/numbers/bullet.test.ts`, `packages/render/src/charts/numbers/bullet.ts`, `packages/render/src/charts/numbers/calendar-heatmap.test.ts`, `packages/render/src/charts/numbers/calendar-heatmap.ts`, `packages/render/src/charts/numbers/index.ts`, `packages/render/src/charts/numbers/kpi-sparkline.test.ts`, `packages/render/src/charts/numbers/kpi-sparkline.ts`, `packages/render/src/charts/numbers/table.test.ts`, `packages/render/src/charts/numbers/table.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C4`):

1. `pnpm --filter @plotlume/render test` -> exit 0, output does not contain ` failed`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
4. `pnpm --filter @plotlume/render build` -> exit 0
5. `node -e "import('./packages/render/dist/index.js').then((m) => console.log('supported ' + m.supportedTypes().length))"` -> exit 0, output contains `supported 46`
<!-- END GENERATED SCOPE -->

## Goal

Prove that every renderer built so far passes its own tests and the shared conformance test,
that the render package typechecks and that the repository is formatted.

This is the last chart phase: the gate also builds the package and checks that all 46 catalog
types have a renderer (`supported 46`).

## Phase summary

| Card | Delivered |
|---|---|
| T032 | Render the Symbol map chart |
| T033 | Render the Tile grid map chart |
| T034 | Render the Hex map chart |
| T035 | Render the KPI + sparkline chart |
| T036 | Render the Bullet chart |
| T037 | Render the Table chart |
| T038 | Render the Calendar heatmap chart |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C4`.
The last line must be `GATE PASS C4`.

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

- `verify.ps1 -Card C4` prints `GATE PASS C4`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C4: Phase 4 checkpoint: maps and number charts render and conform
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
