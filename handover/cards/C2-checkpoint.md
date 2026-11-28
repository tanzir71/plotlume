# C2: Phase 2 checkpoint: part-to-whole and distribution charts render and conform

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C2 (checkpoint), phase 2 |
| Depends on | T024 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R1, R2, R13 |

**Create:** none

**Modify:** `packages/render/src/charts/distribution/beeswarm.test.ts`, `packages/render/src/charts/distribution/beeswarm.ts`, `packages/render/src/charts/distribution/box-plot.test.ts`, `packages/render/src/charts/distribution/box-plot.ts`, `packages/render/src/charts/distribution/index.ts`, `packages/render/src/charts/distribution/ridgeline.test.ts`, `packages/render/src/charts/distribution/ridgeline.ts`, `packages/render/src/charts/distribution/violin.test.ts`, `packages/render/src/charts/distribution/violin.ts`, `packages/render/src/charts/part/donut.test.ts`, `packages/render/src/charts/part/donut.ts`, `packages/render/src/charts/part/index.ts`, `packages/render/src/charts/part/sunburst.test.ts`, `packages/render/src/charts/part/sunburst.ts`, `packages/render/src/charts/part/treemap.test.ts`, `packages/render/src/charts/part/treemap.ts`, `packages/render/src/charts/part/waffle.test.ts`, `packages/render/src/charts/part/waffle.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C2`):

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
| T017 | Render the Donut chart |
| T018 | Render the Treemap chart |
| T019 | Render the Waffle chart |
| T020 | Render the Sunburst chart |
| T021 | Render the Box plot chart |
| T022 | Render the Beeswarm chart |
| T023 | Render the Ridgeline chart |
| T024 | Render the Violin chart |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C2`.
The last line must be `GATE PASS C2`.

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

- `verify.ps1 -Card C2` prints `GATE PASS C2`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C2: Phase 2 checkpoint: part-to-whole and distribution charts render and conform
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
