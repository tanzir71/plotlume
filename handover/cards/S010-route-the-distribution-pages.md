# S010: Route the distribution pages

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S010 (seam), phase 13 |
| Depends on | T087 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S010: web-distribution -> web-app (register): ActionRunsPage, AgentsPage, DataSourcesPage |
| Requirements | R19 |

**Create:** none

**Modify:** `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`

**Read only:** `apps/web/src/distribution/ActionRunsPage.tsx`, `apps/web/src/distribution/AgentsPage.tsx`, `apps/web/src/distribution/DataSourcesPage.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S010`):

1. `pnpm --filter @plotlume/web test src/App.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web test --maxWorkers=2` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/App.tsx apps/web/src/App.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/app/data`, `/app/action` and `/app/agents` open inside the dashboard with noindex metadata.

## Context

Seam web-distribution → web-app (register). T084 to T086 built the three pages; each route uses the existing `dashboard()` helper in `AppRoutes`.

## Contracts (do not modify)

```ts
// apps/web/src/distribution/ActionRunsPage.tsx
/** Action runs at /app/action: set up the GitHub Action and read its recent runs (sample data while in preview). */
export function ActionRunsPage();
```

```ts
// apps/web/src/distribution/AgentsPage.tsx
/** Agents (MCP) at /app/agents: connect a client, choose the tools agents may use, cap their spend. */
export function AgentsPage();
```

```ts
// apps/web/src/distribution/DataSourcesPage.tsx
/** Data sources at /app/data: where each chart's rows come from. Raw rows are not stored, so this lists origins only. */
export function DataSourcesPage();
```

## Touch list

- `apps/web/src/App.tsx`: three imports above `// @seam:web-imports`, three routes above `{/* @seam:web-routes */}`.
- `apps/web/src/App.test.tsx`: new route table test after the `/app` redirect test.

## Steps

1. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { ActionRunsPage } from './distribution/ActionRunsPage';
```

2. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { AgentsPage } from './distribution/AgentsPage';
```

3. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { DataSourcesPage } from './distribution/DataSourcesPage';
```

4. In `apps/web/src/App.tsx`, insert this block directly above the line `{/* @seam:web-routes */}` (keep the anchor line):

```tsx
      <Route
        path="/app/data"
        element={dashboard('/app/data', 'Data sources', <DataSourcesPage />)}
      />
      <Route
        path="/app/action"
        element={dashboard('/app/action', 'Action runs', <ActionRunsPage />)}
      />
      <Route path="/app/agents" element={dashboard('/app/agents', 'Agents', <AgentsPage />)} />
```

5. In `apps/web/src/App.test.tsx`, replace this block (it occurs exactly once):

```tsx
  it('opens the studio without the dashboard shell'
```

   with this block:

```tsx
  it.each([
    ['/app/data', 'Data sources'],
    ['/app/action', 'Keep charts current with GitHub Actions'],
    ['/app/agents', 'Connect an agent'],
  ])('renders %s inside the dashboard', async (path, heading) => {
    renderRoute(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Dashboard navigation' })).toBeTruthy();
  });

  it('opens the studio without the dashboard shell'
```

6. Run `pnpm exec prettier --write apps/web/src/App.tsx apps/web/src/App.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "renders the landing page promise and deterministic metadata" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders the landing page promise and deterministic metadata")
- WHEN the behaviour in "renders a chart type page and a 404 for unknown types" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders a chart type page and a 404 for unknown types")
- WHEN the behaviour in "shows only the approved prepaid pricing" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows only the approved prepaid pricing")
- WHEN the behaviour in "documents API endpoints and embed themes with real shipped examples" is exercised THE SYSTEM SHALL do what that test asserts. (test: "documents API endpoints and embed themes with real shipped examples")
- WHEN the behaviour in "applies the shared system theme preference to the public product" is exercised THE SYSTEM SHALL do what that test asserts. (test: "applies the shared system theme preference to the public product")
- WHEN the behaviour in "renders stable not-found UI for /404 and unknown routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders stable not-found UI for /404 and unknown routes")
- WHEN the behaviour in "owns canonical noindex metadata for dashboard routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "owns canonical noindex metadata for dashboard routes")
- WHEN the behaviour in "fails safely when live authentication is not configured" is exercised THE SYSTEM SHALL do what that test asserts. (test: "fails safely when live authentication is not configured")
- WHEN the behaviour in "redirects /app to the fixture charts library" is exercised THE SYSTEM SHALL do what that test asserts. (test: "redirects /app to the fixture charts library")
- WHEN the behaviour in "opens the studio without the dashboard shell" is exercised THE SYSTEM SHALL do what that test asserts. (test: "opens the studio without the dashboard shell")
- WHEN the behaviour in "updates model and data tab selection locally" is exercised THE SYSTEM SHALL do what that test asserts. (test: "updates model and data tab selection locally")
- WHEN the behaviour in "validates input then generates a deterministic local result" is exercised THE SYSTEM SHALL do what that test asserts. (test: "validates input then generates a deterministic local result")
- WHEN the behaviour in "supports result tabs and copy confirmation" is exercised THE SYSTEM SHALL do what that test asserts. (test: "supports result tabs and copy confirmation")
- WHEN the behaviour in "keeps fixture API keys show-once and only stores an opted-in live key in session" is exercised THE SYSTEM SHALL do what that test asserts. (test: "keeps fixture API keys show-once and only stores an opted-in live key in session")
- WHEN the behaviour in "visibly disables checkout in fixture billing" is exercised THE SYSTEM SHALL do what that test asserts. (test: "visibly disables checkout in fixture billing")
- WHEN the behaviour in "renders a noindex fixture embed without dashboard navigation and changes theme" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders a noindex fixture embed without dashboard navigation and changes theme")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S010`.
The last line must be `GATE PASS S010`. On `GATE FAIL S010 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card S010` prints `GATE PASS S010`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S010: Route the distribution pages
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
