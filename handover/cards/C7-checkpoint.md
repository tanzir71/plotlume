# C7: Phase 7 checkpoint: the API serves v2 specs and SVG

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C7 (checkpoint), phase 7 |
| Depends on | S003 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R10, R13 |

**Create:** none

**Modify:** `apps/api/src/app.ts`, `apps/api/src/v2-public.integration.test.ts`, `apps/api/src/v2-public.test.ts`, `apps/api/src/v2-public.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C7`):

1. `pnpm --filter @plotlume/api test` -> exit 0, output does not contain ` failed`
2. `pnpm --filter @plotlume/api typecheck` -> exit 0
3. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
<!-- END GENERATED SCOPE -->

## Goal

Prove that the whole API test suite passes in the Workers runtime with the v2 routes mounted, and that the API typechecks.

## Phase summary

| Card | Delivered |
|---|---|
| T049 | Build the v2 public spec and SVG routes |
| S003 | Mount the v2 public routes in the API app |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C7`.
The last line must be `GATE PASS C7`.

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

- `verify.ps1 -Card C7` prints `GATE PASS C7`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C7: Phase 7 checkpoint: the API serves v2 specs and SVG
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
