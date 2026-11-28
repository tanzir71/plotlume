# C10: Phase 10 checkpoint: chart type pages are live and prerendered

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C10 (checkpoint), phase 10 |
| Depends on | S006 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R15, R13 |

**Create:** none

**Modify:** `apps/web/src/App.test.tsx`, `apps/web/src/App.tsx`, `apps/web/src/charts/ChartTypePage.test.tsx`, `apps/web/src/charts/ChartTypePage.tsx`, `apps/web/src/charts/chart-type-page.css`, `apps/web/src/charts/content.test.ts`, `apps/web/src/charts/content.ts`, `apps/web/src/seo/routes.ts`, `scripts/prerender.test.ts`, `scripts/prerender.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C10`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test --maxWorkers=2` -> exit 0, output does not contain ` failed`
4. `pnpm test:prerender` -> exit 0, output contains `Validated 52 prerendered public routes.`
<!-- END GENERATED SCOPE -->

## Goal

Prove phase 10 is complete: formatting, types, every test suite and the prerendered site are green.

## Phase summary

T067 to T069 and S006 added content, SEO routes and the page for all 46 chart types; the build now prerenders 52 routes.

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C10`.
The last line must be `GATE PASS C10`. On `GATE FAIL C10 <step>`, open the log the gate names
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

- `verify.ps1 -Card C10` prints `GATE PASS C10`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C10: Phase 10 checkpoint: chart type pages are live and prerendered
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
