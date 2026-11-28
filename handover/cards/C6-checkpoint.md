# C6: Phase 6 checkpoint: the embed element renders real charts and bundles

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C6 (checkpoint), phase 6 |
| Depends on | T048 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R8, R9, R13 |

**Create:** none

**Modify:** `packages/embed/demo/index.html`, `packages/embed/demo/revenue-by-channel.json`, `packages/embed/scripts/bundle.ts`, `packages/embed/src/demo.test.ts`, `packages/embed/src/element.test.ts`, `packages/embed/src/element.ts`, `packages/embed/src/index.test.ts`, `packages/embed/src/index.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C6`):

1. `pnpm --filter @plotlume/embed test` -> exit 0, output does not contain ` failed`
2. `pnpm --filter @plotlume/embed typecheck` -> exit 0
3. `pnpm --filter @plotlume/embed bundle` -> exit 0, output contains `Bundle: dist/plotlume-chart.js`
4. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
<!-- END GENERATED SCOPE -->

## Goal

Prove that the embed package passes all its tests with the real renderer, typechecks and bundles.

## Phase summary

| Card | Delivered |
|---|---|
| T046 | Build the plotlume-chart custom element |
| S002 | Register plotlume-chart with the real renderer in the embed entry |
| T047 | Bundle the embed as one script for static sites |
| T048 | Add the GitHub Pages demo page |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C6`.
The last line must be `GATE PASS C6`.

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

- `verify.ps1 -Card C6` prints `GATE PASS C6`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C6: Phase 6 checkpoint: the embed element renders real charts and bundles
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
