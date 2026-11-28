# C5: Phase 5 checkpoint: exports, adapters and gallery work together

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C5 (checkpoint), phase 5 |
| Depends on | T045 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R4, R5, R6, R7, R13 |

**Create:** none

**Modify:** `packages/render/scripts/build-gallery.ts`, `packages/render/src/exports/embed-snippet.test.ts`, `packages/render/src/exports/embed-snippet.ts`, `packages/render/src/exports/html.test.ts`, `packages/render/src/exports/html.ts`, `packages/render/src/exports/json.test.ts`, `packages/render/src/exports/json.ts`, `packages/render/src/exports/mermaid.test.ts`, `packages/render/src/exports/mermaid.ts`, `packages/render/src/index.ts`, `packages/render/src/public-api.test.ts`, `packages/render/src/recommend.test.ts`, `packages/render/src/recommend.ts`, `packages/render/src/upgrade.test.ts`, `packages/render/src/upgrade.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C5`):

1. `pnpm --filter @plotlume/render test` -> exit 0, output does not contain ` failed`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm --filter @plotlume/render gallery` -> exit 0, output contains `Gallery: 46 charts written to dist/gallery`
4. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
<!-- END GENERATED SCOPE -->

## Goal

Prove that the exports, the v1 adapter, the recommendations and the public entry pass their tests with every renderer, and that the gallery builds.

## Phase summary

| Card | Delivered |
|---|---|
| T039 | Export a chart as a standalone HTML page |
| T040 | Export a chart as Mermaid source |
| T041 | Export a chart as canonical JSON |
| T042 | Export a chart as an embed snippet for static pages |
| T043 | Upgrade stored v1 specs to chart spec v2 |
| T044 | Recommend chart types for a dataset |
| S001 | Re-export the render exports and adapters from @plotlume/render |
| T045 | Build the static chart gallery |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C5`.
The last line must be `GATE PASS C5`.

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

- `verify.ps1 -Card C5` prints `GATE PASS C5`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C5: Phase 5 checkpoint: exports, adapters and gallery work together
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
