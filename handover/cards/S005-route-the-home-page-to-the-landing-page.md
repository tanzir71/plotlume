# S005: Route the home page to the landing page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S005 (seam), phase 9 |
| Depends on | T065 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S005: web-landing -> web-app (register): LandingPage |
| Requirements | R14 |

**Create:** none

**Modify:** `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`, `apps/web/src/live-hydration.test.tsx`

**Read only:** `apps/web/src/landing/LandingPage.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S005`):

1. `pnpm --filter @plotlume/web test src/App.test.tsx src/live-hydration.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web test --maxWorkers=2` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/App.tsx apps/web/src/App.test.tsx apps/web/src/live-hydration.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Visiting `/` shows the new landing page; the old `HomePage` is no longer routed.

## Context

Seam web-landing → web-app (register). T065 built `LandingPage`. The home page test in `App.test.tsx` and the hydration test now look for the landing copy. `apps/web/src/pages/HomePage.tsx` stays in the repo unrouted.

## Contracts (do not modify)

```ts
// apps/web/src/landing/LandingPage.tsx
/** The marketing home page, in the Figma section order. */
export function LandingPage();
```

## Touch list

- `apps/web/src/App.tsx`: import of `HomePage` removed; `LandingPage` import above `// @seam:web-imports`; the `/` route element.
- `apps/web/src/App.test.tsx`: the home page test.
- `apps/web/src/live-hydration.test.tsx`: the expected home copy.

## Steps

1. In `apps/web/src/App.tsx`, replace this block (it occurs exactly once):

```tsx
import { HomePage } from './pages/HomePage';
import { InformationPage } from './pages/InformationPage';
```

   with this block:

```tsx
import { InformationPage } from './pages/InformationPage';
```

2. In `apps/web/src/App.tsx`, insert this block directly above the line `// @seam:web-imports` (keep the anchor line):

```tsx
import { LandingPage } from './landing/LandingPage';
```

3. In `apps/web/src/App.tsx`, replace this block (it occurs exactly once):

```tsx
<Route path="/" element={<HomePage />} />
```

   with this block:

```tsx
<Route path="/" element={<LandingPage />} />
```

4. In `apps/web/src/App.test.tsx`, replace this block (it occurs exactly once):

```tsx
  it('renders the exact homepage promise and deterministic metadata', async () => {
    renderRoute('/');

    expect(
      screen.getByRole('heading', { name: 'Make your data impossible to miss.' }),
    ).toBeTruthy();
    expect(screen.getByText('The AI chart API for JSON and CSV.', { exact: false })).toBeTruthy();
    expect(
      screen.getByText(
        'Revenue increased from 50 in 2022 to 93 in 2026, a 38% total growth. Growth accelerated after 2024, with the largest gain in the final year.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText('Revenue reached a new high in 2026 at 93, up 20% year over year.'),
    ).toBeTruthy();
    expect(
      screen.getByText('Growth accelerated after 2024, adding 29 units across the last two years.'),
    ).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Get API key' })[0]?.getAttribute('href')).toBe(
      '/app/api-keys',
    );
    await waitFor(() => expect(document.title).toBe('Plotlume — AI Chart API for JSON & CSV'));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain('/');
    const examples = screen.getByTestId('home-api-examples').textContent ?? '';
    expect(examples).toContain('"mode": "flash"');
    expect(examples).toContain('"format": "json"');
    expect(examples).toContain('"rows": [{');
    expect(examples).toContain('"card": {');
    expect(examples).toContain('Status  201');
    expect(examples).not.toContain('"type": "json"');
    const response = JSON.parse(
      screen.getByTestId('home-response-example').textContent ?? '{}',
    ) as {
      card?: { findings?: string[] };
      findings?: string[];
    };
    expect(response.findings).toBeUndefined();
    expect(response.card?.findings).toEqual(['Revenue reached a new high in 2026.']);
    expect(createChartResponseSchema.safeParse(response).success).toBe(true);
  });
```

   with this block:

```tsx
  it('renders the landing page promise and deterministic metadata', async () => {
    renderRoute('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Charts you can commit.' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Open the studio/ })[0]?.getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('heading', { name: 'Where Plotlume fits.' })).toBeTruthy();
    await waitFor(() => expect(document.title).toBe('Plotlume — Charts you can commit'));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://plotlume.com/',
    );
  });
```

5. In `apps/web/src/live-hydration.test.tsx`, replace this block (it occurs exactly once):

```tsx
expect(container.textContent).toContain('Make your data impossible to miss.');
```

   with this block:

```tsx
expect(container.textContent).toContain('Charts you can commit.');
```

6. Run `pnpm exec prettier --write apps/web/src/App.tsx apps/web/src/App.test.tsx apps/web/src/live-hydration.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "renders the landing page promise and deterministic metadata" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders the landing page promise and deterministic metadata")
- WHEN the behaviour in "mounts Clerk only after a matching server and client provider tree hydrates" is exercised THE SYSTEM SHALL do what that test asserts. (test: "mounts Clerk only after a matching server and client provider tree hydrates")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S005`.
The last line must be `GATE PASS S005`. On `GATE FAIL S005 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not delete `HomePage.tsx`.

## Done when

- `verify.ps1 -Card S005` prints `GATE PASS S005`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S005: Route the home page to the landing page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
