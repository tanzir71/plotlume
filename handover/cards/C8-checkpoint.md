# C8: Final checkpoint: the whole repository is green and builds

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C8 (checkpoint), phase 8 |
| Depends on | T052 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R11, R12, R13 |

**Create:** none

**Modify:** `apps/web/src/App.tsx`, `apps/web/src/components/PortableChart.test.tsx`, `apps/web/src/components/PortableChart.tsx`, `apps/web/src/gallery-route.test.tsx`, `apps/web/src/pages/GalleryPage.test.tsx`, `apps/web/src/pages/GalleryPage.tsx`, `apps/web/src/styles.css`, `packages/embed/README.md`, `packages/embed/src/readme.test.ts`, `packages/render/README.md`, `packages/render/src/readme.test.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C8`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test` -> exit 0, output does not contain ` failed`
4. `pnpm build` -> exit 0, output contains `Verified 17 compiled public package imports.`
5. `pnpm --filter @plotlume/embed bundle` -> exit 0, output contains `Bundle: dist/plotlume-chart.js`
<!-- END GENERATED SCOPE -->

## Goal

Prove the release gate: formatting, typecheck, every test suite, the full build (including the web prerender and the public exports check) and the embed bundle.

## Phase summary

| Card | Delivered |
|---|---|
| T050 | Add the PortableChart React component |
| T051 | Build the chart gallery page |
| S004 | Route /gallery to the chart gallery page |
| T052 | Document the render and embed packages |

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C8`.
The last line must be `GATE PASS C8`.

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

- `verify.ps1 -Card C8` prints `GATE PASS C8`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C8: Final checkpoint: the whole repository is green and builds
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
