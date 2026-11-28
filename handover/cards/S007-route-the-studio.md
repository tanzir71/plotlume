# S007: Route the studio

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S007 (seam), phase 11 |
| Depends on | T079 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S007: web-studio -> web-app (register): StudioPage |
| Requirements | R16 |

**Create:** none

**Modify:** `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`

**Read only:** `apps/web/src/studio/StudioPage.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S007`):

1. `pnpm --filter @plotlume/web test src/App.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web test --maxWorkers=2` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/App.tsx apps/web/src/App.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Signed-in and fixture users reach the studio at `/app/studio`, full screen without the dashboard shell, with noindex metadata.

## Context

Seam web-studio → web-app (register). T079 built `StudioPage`. The route wraps it in `ProtectedApp` and a noindex `Seo`, like the dashboard routes.

## Contracts (do not modify)

```ts
// apps/web/src/studio/StudioPage.tsx
/**
 * The chart studio at /app/studio. Query parameters: `sample` loads a sample, `type` switches to a chart type
 * after loading, and `state` (generating, too-large, no-credits, flagged) opens a state for review.
 */
export function StudioPage({
  stepMs = 350,
  workspace = 'acme',
}: {
  stepMs?: number;
  workspace?: string;
});
```

## Touch list

- `apps/web/src/App.tsx`: import above `// @seam:web-imports`, route above `{/* @seam:web-routes */}`.
- `apps/web/src/App.test.tsx`: new studio test before "updates model and data tab selection locally".

## Steps

1. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { StudioPage } from './studio/StudioPage';
```

2. In `apps/web/src/App.tsx`, insert this block directly above the line `{/* @seam:web-routes */}` (keep the anchor line):

```tsx
      <Route
        path="/app/studio"
        element={
          <>
            <Seo
              title="Studio — Plotlume"
              description="Make a chart from your data in the Plotlume studio."
              path="/app/studio"
              noindex
              structuredData={[]}
            />
            <ProtectedApp>
              <StudioPage />
            </ProtectedApp>
          </>
        }
      />
```

3. In `apps/web/src/App.test.tsx`, replace this block (it occurs exactly once):

```tsx
  it('updates model and data tab selection locally'
```

   with this block:

```tsx
  it('opens the studio without the dashboard shell', async () => {
    renderRoute('/app/studio');
    expect(await screen.findByRole('heading', { name: 'Make your first chart' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Dashboard navigation' })).toBeNull();
    await waitFor(() => expect(document.title).toBe('Studio — Plotlume'));
  });

  it('updates model and data tab selection locally'
```

4. Run `pnpm exec prettier --write apps/web/src/App.tsx apps/web/src/App.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "opens the studio without the dashboard shell" is exercised THE SYSTEM SHALL do what that test asserts. (test: "opens the studio without the dashboard shell")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S007`.
The last line must be `GATE PASS S007`. On `GATE FAIL S007 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card S007` prints `GATE PASS S007`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S007: Route the studio
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
