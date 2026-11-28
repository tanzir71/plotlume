# C14: Final checkpoint: the redesigned app is green and builds

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C14 (checkpoint), phase 14 |
| Depends on | T088 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R13, R21 |

**Create:** none

**Modify:** `e2e/fixture-preview.spec.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C14`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test --maxWorkers=2` -> exit 0, output does not contain ` failed`
4. `pnpm test:prerender` -> exit 0, output contains `Validated 52 prerendered public routes.`
5. `pnpm build` -> exit 0, output contains `Verified 17 compiled public package imports.`
6. `pnpm test:e2e:list` -> exit 0, output contains `Total: 11 tests in 1 file`
<!-- END GENERATED SCOPE -->

## Goal

Prove phase 14 is complete: formatting, types, every test suite and the prerendered site are green.

## Phase summary

Phases 9 to 13 built every Figma screen; T088 rewrote the end-to-end suite. This checkpoint runs every gate, the production build and the prerender check.

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C14`.
The last line must be `GATE PASS C14`. On `GATE FAIL C14 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Allowed fixes

- Fix a failing gate only inside the files listed under Modify, and only to make an existing test or check pass.
- Run `pnpm exec prettier --write <file>` for a file that `pnpm lint` reports.
- If a fix needs any other file, a new dependency or a changed test expectation, stop and write a BLOCKED entry.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not start the next phase.

## Done when

- `verify.ps1 -Card C14` prints `GATE PASS C14`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C14: Final checkpoint: the redesigned app is green and builds
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
