# C12: Phase 12 checkpoint: publishing and the library work

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C12 (checkpoint), phase 12 |
| Depends on | S009 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R17, R18, R13 |

**Create:** none

**Modify:** `apps/web/src/App.test.tsx`, `apps/web/src/App.tsx`, `apps/web/src/app/DashboardShell.test.tsx`, `apps/web/src/app/DashboardShell.tsx`, `apps/web/src/app/dashboard-shell.css`, `apps/web/src/library/LibraryPage.test.tsx`, `apps/web/src/library/LibraryPage.tsx`, `apps/web/src/library/library.css`, `apps/web/src/publish/PublishDialog.test.tsx`, `apps/web/src/publish/PublishDialog.tsx`, `apps/web/src/publish/exports.test.ts`, `apps/web/src/publish/exports.ts`, `apps/web/src/publish/publish-dialog.css`, `apps/web/src/studio/StudioPage.test.tsx`, `apps/web/src/studio/StudioPage.tsx`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C12`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test --maxWorkers=2` -> exit 0, output does not contain ` failed`
4. `pnpm test:prerender` -> exit 0, output contains `Validated 52 prerendered public routes.`
<!-- END GENERATED SCOPE -->

## Goal

Prove phase 12 is complete: formatting, types, every test suite and the prerendered site are green.

## Phase summary

T080 to T083, S008 and S009 built the exports and the publish dialog, wired it into the studio, redesigned the dashboard navigation and routed the charts library.

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C12`.
The last line must be `GATE PASS C12`. On `GATE FAIL C12 <step>`, open the log the gate names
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

- `verify.ps1 -Card C12` prints `GATE PASS C12`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C12: Phase 12 checkpoint: publishing and the library work
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
