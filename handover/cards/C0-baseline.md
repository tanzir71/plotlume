# C0: Baseline checkpoint: the planner baseline is green

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C0 (checkpoint), phase 0 |
| Depends on | none |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R13 |

**Create:** none

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C0`):

1. `pnpm install --frozen-lockfile` -> exit 0
2. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
3. `pnpm typecheck` -> exit 0
4. `pnpm test` -> exit 0, output does not contain ` failed`
5. `pnpm check:public-exports` -> exit 0, output contains `Verified 17 compiled public package imports.`
<!-- END GENERATED SCOPE -->

## Goal

Prove on this machine that the repository as the planner left it installs, formats, typechecks,
tests and builds its public packages, before any card changes code.

## Phase summary

| Card | Delivered |
|---|---|
| (planner) | contracts v2, `@plotlume/render` kernel with one worked renderer per family, `@plotlume/embed` scaffold, seam anchors, repo config |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C0`.
The last line must be `GATE PASS C0`. The gate runs, one at a time: `pnpm install
--frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm check:public-exports`.

## Allowed fixes

None. This card changes no file. If a gate fails, STOP and write a BLOCKED entry with the failing
command and the last 30 lines of its log. Typical causes are environmental (Node older than 24,
pnpm missing, a locked file); name the cause you see.

## Do NOT

- Do not edit any file, including formatting fixes.
- Do not run `pnpm install` without `--frozen-lockfile`.
- Do not edit, skip or delete tests.

## Done when

- `verify.ps1 -Card C0` prints `GATE PASS C0`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C0: Baseline checkpoint: the planner baseline is green
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
