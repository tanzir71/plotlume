# C9: Phase 9 checkpoint: the public site is redesigned

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | C9 (checkpoint), phase 9 |
| Depends on | T066 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14, R13 |

**Create:** none

**Modify:** `apps/web/src/App.test.tsx`, `apps/web/src/App.tsx`, `apps/web/src/auth/AuthRuntime.test.tsx`, `apps/web/src/components/PublicShell.test.tsx`, `apps/web/src/components/PublicShell.tsx`, `apps/web/src/components/public-shell.css`, `apps/web/src/landing/ActionSection.test.tsx`, `apps/web/src/landing/ActionSection.tsx`, `apps/web/src/landing/AgentsSection.test.tsx`, `apps/web/src/landing/AgentsSection.tsx`, `apps/web/src/landing/ChartTypes.test.tsx`, `apps/web/src/landing/ChartTypes.tsx`, `apps/web/src/landing/Comparison.test.tsx`, `apps/web/src/landing/Comparison.tsx`, `apps/web/src/landing/Destinations.test.tsx`, `apps/web/src/landing/Destinations.tsx`, `apps/web/src/landing/FinalCta.test.tsx`, `apps/web/src/landing/FinalCta.tsx`, `apps/web/src/landing/Hero.test.tsx`, `apps/web/src/landing/Hero.tsx`, `apps/web/src/landing/LandingPage.test.tsx`, `apps/web/src/landing/LandingPage.tsx`, `apps/web/src/landing/OpenSpec.test.tsx`, `apps/web/src/landing/OpenSpec.tsx`, `apps/web/src/landing/Pricing.test.tsx`, `apps/web/src/landing/Pricing.tsx`, `apps/web/src/landing/Questions.test.tsx`, `apps/web/src/landing/Questions.tsx`, `apps/web/src/landing/Receipts.test.tsx`, `apps/web/src/landing/Receipts.tsx`, `apps/web/src/landing/action-section.css`, `apps/web/src/landing/agents-section.css`, `apps/web/src/landing/chart-types.css`, `apps/web/src/landing/comparison.css`, `apps/web/src/landing/destinations.css`, `apps/web/src/landing/families.ts`, `apps/web/src/landing/final-cta.css`, `apps/web/src/landing/hero.css`, `apps/web/src/landing/open-spec.css`, `apps/web/src/landing/pricing.css`, `apps/web/src/landing/questions.css`, `apps/web/src/landing/receipts.css`, `apps/web/src/live-hydration.test.tsx`, `apps/web/src/pages/PricingPage.test.tsx`, `apps/web/src/pages/PricingPage.tsx`, `apps/web/src/seo/routes.ts`, `scripts/prerender.test.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C9`):

1. `pnpm lint` -> exit 0, output contains `All matched files use Prettier code style!`
2. `pnpm typecheck` -> exit 0
3. `pnpm test --maxWorkers=2` -> exit 0, output does not contain ` failed`
4. `pnpm test:prerender` -> exit 0, output contains `Validated 6 prerendered public routes.`
<!-- END GENERATED SCOPE -->

## Goal

Prove phase 9 is complete: formatting, types, every test suite and the prerendered site are green.

## Phase summary

T053 to T066 and S005 redesigned the public header and footer, built the eleven landing sections and the landing page, routed `/` to it and rebuilt `/pricing`.

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card C9`.
The last line must be `GATE PASS C9`. On `GATE FAIL C9 <step>`, open the log the gate names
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

- `verify.ps1 -Card C9` prints `GATE PASS C9`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### C9: Phase 9 checkpoint: the public site is redesigned
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
