# C13: Phase 13 checkpoint: distribution pages and the embed are redesigned

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C13 (checkpoint), phase 13 |
| Depends on | S010 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R19, R20, R13 |

**Create:** none

**Modify:** `apps/web/src/App.test.tsx`, `apps/web/src/App.tsx`, `apps/web/src/distribution/ActionRunsPage.test.tsx`, `apps/web/src/distribution/ActionRunsPage.tsx`, `apps/web/src/distribution/AgentsPage.test.tsx`, `apps/web/src/distribution/AgentsPage.tsx`, `apps/web/src/distribution/DataSourcesPage.test.tsx`, `apps/web/src/distribution/DataSourcesPage.tsx`, `apps/web/src/distribution/action-runs.css`, `apps/web/src/distribution/agents-page.css`, `apps/web/src/distribution/data-sources.css`, `apps/web/src/embed/EmbedPage.test.tsx`, `apps/web/src/embed/EmbedPage.tsx`, `apps/web/src/embed/embed-page.css`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C13`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test --maxWorkers=2` -> exit 0, output does not contain ` failed`
4. `pnpm test:prerender` -> exit 0, output contains `Validated 52 prerendered public routes.`
<!-- END GENERATED SCOPE -->

## Goal

Prove phase 13 is complete: formatting, types, every test suite and the prerendered site are green.

## Phase summary

T084 to T087 and S010 built the Action runs, agents and data sources pages, routed them, and redesigned the hosted embed.

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C13`.
The last line must be `GATE PASS C13`. On `GATE FAIL C13 <step>`, open the log the gate names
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

- `verify.ps1 -Card C13` prints `GATE PASS C13`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C13: Phase 13 checkpoint: distribution pages and the embed are redesigned
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
