# C11: Phase 11 checkpoint: the studio works end to end

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C11 (checkpoint), phase 11 |
| Depends on | S007 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16, R13 |

**Create:** none

**Modify:** `apps/web/src/App.test.tsx`, `apps/web/src/App.tsx`, `apps/web/src/studio/ChartCanvas.test.tsx`, `apps/web/src/studio/ChartCanvas.tsx`, `apps/web/src/studio/DataPanel.test.tsx`, `apps/web/src/studio/DataPanel.tsx`, `apps/web/src/studio/Inspector.test.tsx`, `apps/web/src/studio/Inspector.tsx`, `apps/web/src/studio/PromptBar.test.tsx`, `apps/web/src/studio/PromptBar.tsx`, `apps/web/src/studio/StudioPage.test.tsx`, `apps/web/src/studio/StudioPage.tsx`, `apps/web/src/studio/StudioStates.test.tsx`, `apps/web/src/studio/StudioStates.tsx`, `apps/web/src/studio/StudioTopBar.test.tsx`, `apps/web/src/studio/StudioTopBar.tsx`, `apps/web/src/studio/TypeBrowser.test.tsx`, `apps/web/src/studio/TypeBrowser.tsx`, `apps/web/src/studio/chart-canvas.css`, `apps/web/src/studio/data-panel.css`, `apps/web/src/studio/fit.test.ts`, `apps/web/src/studio/fit.ts`, `apps/web/src/studio/inspector.css`, `apps/web/src/studio/model.test.ts`, `apps/web/src/studio/model.ts`, `apps/web/src/studio/prompt-bar.css`, `apps/web/src/studio/studio-page.css`, `apps/web/src/studio/studio-states.css`, `apps/web/src/studio/studio-top-bar.css`, `apps/web/src/studio/type-browser.css`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C11`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test --maxWorkers=2` -> exit 0, output does not contain ` failed`
4. `pnpm test:prerender` -> exit 0, output contains `Validated 52 prerendered public routes.`
<!-- END GENERATED SCOPE -->

## Goal

Prove phase 11 is complete: formatting, types, every test suite and the prerendered site are green.

## Phase summary

T070 to T079 and S007 built the studio model, its panels, the type browser, the state screens and the page, and routed `/app/studio`.

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C11`.
The last line must be `GATE PASS C11`. On `GATE FAIL C11 <step>`, open the log the gate names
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

- `verify.ps1 -Card C11` prints `GATE PASS C11`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C11: Phase 11 checkpoint: the studio works end to end
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
