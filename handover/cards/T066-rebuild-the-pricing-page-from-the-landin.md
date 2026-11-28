# T066: Rebuild the pricing page from the landing sections

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T066 (build), phase 9 |
| Depends on | S005 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/pages/PricingPage.test.tsx`

**Modify:** `apps/web/src/pages/PricingPage.tsx`, `apps/web/src/seo/routes.ts`, `scripts/prerender.test.ts`, `apps/web/src/App.test.tsx`

**Read only:** `apps/web/src/landing/Pricing.tsx`, `apps/web/src/landing/Questions.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T066`):

1. `pnpm --filter @plotlume/web test src/pages/PricingPage.test.tsx src/App.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm exec vitest run --config scripts/vitest.config.ts scripts/prerender.test.ts` -> exit 0, output contains `Tests  3 passed (3)`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec tsc --noEmit -p tsconfig.tools.json` -> exit 0
5. `pnpm exec prettier --check apps/web/src/pages/PricingPage.tsx apps/web/src/pages/PricingPage.test.tsx apps/web/src/seo/routes.ts scripts/prerender.test.ts apps/web/src/App.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/pricing` shows the landing pricing section with a level-one heading, then the questions, with the free start and the three prepaid packs and no monthly plan.

## Context

Module web-pricing. Reuses `Pricing` (T062, `headingLevel={1}`) and `Questions` (T063). The `/pricing` SEO entry gets a new description and the prerender needle "Free to render"; `scripts/prerender.test.ts` and the pricing test in `App.test.tsx` change to match.

## Contracts (do not modify)

```ts
// apps/web/src/components/PublicShell.tsx
export function PublicFooter();

/** Public site frame: the Figma navigation bar above every marketing and docs page. */
export function PublicShell({ children, docs = false }: { children: ReactNode; docs?: boolean });
```

```ts
// apps/web/src/components/Seo.tsx
export function Seo({
  title,
  description,
  path,
  noindex = false,
  structuredData = defaultStructuredData(description),
}: SeoProps);
```

```ts
// apps/web/src/landing/Pricing.tsx
/** "Free to render. Pay for the AI.": the free start and the prepaid credit packs sold today. */
export function Pricing({ headingLevel = 2 }: { headingLevel?: 1 | 2 });
```

```ts
// apps/web/src/landing/Questions.tsx
/** "Questions, answered.": answers shown in full, no accordions. */
export function Questions();
```

## Current state

- `apps/web/src/pages/PricingPage.test.tsx` does not exist yet.
- `apps/web/src/pages/PricingPage.tsx` exists; the steps below change it exactly as shown.
- `apps/web/src/seo/routes.ts` exists; the steps below change it exactly as shown.
- `scripts/prerender.test.ts` exists; the steps below change it exactly as shown.
- `apps/web/src/App.test.tsx` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Replace the whole content of `apps/web/src/pages/PricingPage.tsx` with exactly this content:

```tsx
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { Pricing } from '../landing/Pricing';
import { Questions } from '../landing/Questions';
import { publicRouteSeo } from '../seo/routes';

const seo = publicRouteSeo('/pricing');

/** The pricing page: the landing pricing section with a level-one heading, then the questions. */
export function PricingPage() {
  return (
    <PublicShell>
      <Seo
        title={seo.title}
        description={seo.description}
        path="/pricing"
        structuredData={seo.structuredData}
      />
      <main id="main" className="pricing-page-v2">
        <Pricing headingLevel={1} />
        <Questions />
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
```

2. Create `apps/web/src/pages/PricingPage.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { PricingPage } from './PricingPage';

describe('PricingPage', () => {
  it('shows the free start, the three packs and the questions without monthly plans', () => {
    const { container } = renderPage(<PricingPage />, '/pricing');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['1,000 credits', '4,000 credits', '12,000 credits'])
      expect(screen.getByText(copy)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Questions,\s*answered\./ })).toBeTruthy();
    expect(container.textContent).not.toMatch(/month/i);
    expect(document.title).toBe('Pricing — Plotlume');
  });
});
```

3. In `apps/web/src/seo/routes.ts`, replace this block (it occurs exactly once):

```ts
    description: 'Simple prepaid Plotlume credits with no subscription.',
    contentNeedle: 'Pay for charts',
```

   with this block:

```ts
    description:
      'Free to render. Prepaid Plotlume credit packs for AI generation, with no subscription.',
    contentNeedle: 'Free to render',
```

4. In `scripts/prerender.test.ts`, replace this block (it occurs exactly once):

```ts
{ path: '/pricing', contentNeedle: 'Pay for charts' }
```

   with this block:

```ts
{ path: '/pricing', contentNeedle: 'Free to render' }
```

5. In `apps/web/src/App.test.tsx`, replace this block (it occurs exactly once):

```tsx
  it('shows only the approved prepaid pricing', () => {
    renderRoute('/pricing');
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['$9', '1,000 credits', '$29', '4,000 credits', '$79', '12,000 credits']) {
      expect(screen.getByText(copy)).toBeTruthy();
    }
    expect(screen.queryByText(/month/i)).toBeNull();
  });
```

   with this block:

```tsx
  it('shows only the approved prepaid pricing', () => {
    renderRoute('/pricing');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['1,000 credits', '$29', '4,000 credits', '$79', '12,000 credits']) {
      expect(screen.getByText(copy)).toBeTruthy();
    }
    expect(screen.queryByText(/month/i)).toBeNull();
  });
```

6. Run `pnpm exec prettier --write apps/web/src/pages/PricingPage.tsx apps/web/src/pages/PricingPage.test.tsx apps/web/src/seo/routes.ts scripts/prerender.test.ts apps/web/src/App.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the free start, the three packs and the questions without monthly plans" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the free start, the three packs and the questions without monthly plans")
- WHEN the behaviour in "renders the landing page promise and deterministic metadata" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders the landing page promise and deterministic metadata")
- WHEN the behaviour in "shows only the approved prepaid pricing" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows only the approved prepaid pricing")
- WHEN the behaviour in "documents API endpoints and embed themes with real shipped examples" is exercised THE SYSTEM SHALL do what that test asserts. (test: "documents API endpoints and embed themes with real shipped examples")
- WHEN the behaviour in "applies the shared system theme preference to the public product" is exercised THE SYSTEM SHALL do what that test asserts. (test: "applies the shared system theme preference to the public product")
- WHEN the behaviour in "renders stable not-found UI for /404 and unknown routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders stable not-found UI for /404 and unknown routes")
- WHEN the behaviour in "owns canonical noindex metadata for dashboard routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "owns canonical noindex metadata for dashboard routes")
- WHEN the behaviour in "fails safely when live authentication is not configured" is exercised THE SYSTEM SHALL do what that test asserts. (test: "fails safely when live authentication is not configured")
- WHEN the behaviour in "redirects /app to the fixture-safe playground" is exercised THE SYSTEM SHALL do what that test asserts. (test: "redirects /app to the fixture-safe playground")
- WHEN the behaviour in "updates model and data tab selection locally" is exercised THE SYSTEM SHALL do what that test asserts. (test: "updates model and data tab selection locally")
- WHEN the behaviour in "validates input then generates a deterministic local result" is exercised THE SYSTEM SHALL do what that test asserts. (test: "validates input then generates a deterministic local result")
- WHEN the behaviour in "supports result tabs and copy confirmation" is exercised THE SYSTEM SHALL do what that test asserts. (test: "supports result tabs and copy confirmation")
- WHEN the behaviour in "keeps fixture API keys show-once and only stores an opted-in live key in session" is exercised THE SYSTEM SHALL do what that test asserts. (test: "keeps fixture API keys show-once and only stores an opted-in live key in session")
- WHEN the behaviour in "visibly disables checkout in fixture billing" is exercised THE SYSTEM SHALL do what that test asserts. (test: "visibly disables checkout in fixture billing")
- WHEN the behaviour in "renders a noindex fixture embed without dashboard navigation and changes theme" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders a noindex fixture embed without dashboard navigation and changes theme")
- WHEN the behaviour in "requires the six canonical public routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "requires the six canonical public routes")
- WHEN the behaviour in "rejects route shells without route content or complete metadata" is exercised THE SYSTEM SHALL do what that test asserts. (test: "rejects route shells without route content or complete metadata")
- WHEN the behaviour in "accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap" is exercised THE SYSTEM SHALL do what that test asserts. (test: "accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T066`.
The last line must be `GATE PASS T066`. On `GATE FAIL T066 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not change the `Pricing` or `Questions` components.

## Done when

- `verify.ps1 -Card T066` prints `GATE PASS T066`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T066: Rebuild the pricing page from the landing sections
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
