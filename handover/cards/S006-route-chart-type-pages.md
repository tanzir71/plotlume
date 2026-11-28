# S006: Route chart type pages

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S006 (seam), phase 10 |
| Depends on | T069 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S006: web-charts -> web-app (register): ChartTypePage |
| Requirements | R15 |

**Create:** none

**Modify:** `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`

**Read only:** `apps/web/src/charts/ChartTypePage.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S006`):

1. `pnpm --filter @plotlume/web test src/App.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web test --maxWorkers=2` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/App.tsx apps/web/src/App.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Visiting `/charts/sankey` shows the Sankey chart page; an unknown type shows "Page not found".

## Context

Seam web-charts → web-app (register). T069 built `ChartTypePage`, which reads `:type` with `useParams`.

## Contracts (do not modify)

```ts
// apps/web/src/charts/ChartTypePage.tsx
/** Public page for one chart type, at /charts/:type. Unknown types render the 404 page. */
export function ChartTypePage();
```

## Touch list

- `apps/web/src/App.tsx`: import above `// @seam:web-imports`, route above `{/* @seam:web-routes */}`.
- `apps/web/src/App.test.tsx`: new chart type test before the SEO route table test.

## Steps

1. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { ChartTypePage } from './charts/ChartTypePage';
```

2. In `apps/web/src/App.tsx`, insert this block directly above the line `{/* @seam:web-routes */}` (keep the anchor line):

```tsx
      <Route path="/charts/:type" element={<ChartTypePage />} />
```

3. In `apps/web/src/App.test.tsx`, replace this block (it occurs exactly once):

```tsx
  it.each([
```

   with this block:

```tsx
  it('renders a chart type page and a 404 for unknown types', async () => {
    const { unmount } = renderRoute('/charts/sankey');
    expect(screen.getByRole('heading', { level: 1, name: 'Sankey chart' })).toBeTruthy();
    await waitFor(() => expect(document.title).toBe('Sankey chart — Plotlume'));
    unmount();
    renderRoute('/charts/not-a-type');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });

  it.each([
```

4. Run `pnpm exec prettier --write apps/web/src/App.tsx apps/web/src/App.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "renders a chart type page and a 404 for unknown types" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders a chart type page and a 404 for unknown types")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S006`.
The last line must be `GATE PASS S006`. On `GATE FAIL S006 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card S006` prints `GATE PASS S006`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S006: Route chart type pages
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
