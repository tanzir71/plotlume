# S009: Route the charts library

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S009 (seam), phase 12 |
| Depends on | T083 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S009: web-library -> web-app (register): LibraryPage |
| Requirements | R18 |

**Create:** none

**Modify:** `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`

**Read only:** `apps/web/src/library/LibraryPage.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S009`):

1. `pnpm --filter @plotlume/web test src/App.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web test --maxWorkers=2` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/App.tsx apps/web/src/App.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/app/charts` shows the charts library and `/app` redirects there instead of the playground.

## Context

Seam web-library → web-app (register). T083 built `LibraryPage`. The `ChartsPage` import leaves `App.tsx` because `LibraryPage` renders it in live mode.

## Contracts (do not modify)

```ts
// apps/web/src/library/LibraryPage.tsx
/** The Charts library at /app/charts. Live mode keeps the chart history page until the library API exists. */
export function LibraryPage({ config }: { config: RuntimeConfig });
```

## Touch list

- `apps/web/src/App.tsx`: import above `// @seam:web-imports`, the AccountPages import, the `/app` redirect and the `/app/charts` element.
- `apps/web/src/App.test.tsx`: the `/app` redirect test.

## Steps

1. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { LibraryPage } from './library/LibraryPage';
```

2. In `apps/web/src/App.tsx`, replace this block (it occurs exactly once):

```tsx
import { ApiKeysPage, BillingPage, ChartsPage, UsagePage } from './app/AccountPages';
```

   with this block:

```tsx
import { ApiKeysPage, BillingPage, UsagePage } from './app/AccountPages';
```

3. In `apps/web/src/App.tsx`, replace this block (it occurs exactly once):

```tsx
<Route path="/app" element={<Navigate to="/app/playground" replace />} />
```

   with this block:

```tsx
<Route path="/app" element={<Navigate to="/app/charts" replace />} />
```

4. In `apps/web/src/App.tsx`, replace this block (it occurs exactly once):

```tsx
element={dashboard('/app/charts', 'Charts', <ChartsPage config={config} />)}
```

   with this block:

```tsx
element={dashboard('/app/charts', 'Charts', <LibraryPage config={config} />)}
```

5. In `apps/web/src/App.test.tsx`, replace this block (it occurs exactly once):

```tsx
  it('redirects /app to the fixture-safe playground', async () => {
    renderRoute('/app');
    expect(await screen.findByRole('heading', { name: 'Create a chart' })).toBeTruthy();
    const root = screen.getByTestId('application-root');
    expect(root.getAttribute('data-preview-mode')).toBe('fixture');
    expect(root.getAttribute('data-api-access')).toBe('disabled');
    expect(root.getAttribute('data-billing-access')).toBe('disabled');
  });
```

   with this block:

```tsx
  it('redirects /app to the fixture charts library', async () => {
    renderRoute('/app');
    expect(await screen.findByRole('heading', { level: 1, name: 'Charts' })).toBeTruthy();
    const root = screen.getByTestId('application-root');
    expect(root.getAttribute('data-preview-mode')).toBe('fixture');
    expect(root.getAttribute('data-api-access')).toBe('disabled');
    expect(root.getAttribute('data-billing-access')).toBe('disabled');
  });
```

6. Run `pnpm exec prettier --write apps/web/src/App.tsx apps/web/src/App.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "redirects /app to the fixture charts library" is exercised THE SYSTEM SHALL do what that test asserts. (test: "redirects /app to the fixture charts library")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S009`.
The last line must be `GATE PASS S009`. On `GATE FAIL S009 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card S009` prints `GATE PASS S009`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S009: Route the charts library
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
