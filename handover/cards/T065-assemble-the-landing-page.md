# T065: Assemble the landing page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T065 (build), phase 9 |
| Depends on | T064 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/LandingPage.tsx`, `apps/web/src/landing/LandingPage.test.tsx`

**Modify:** `apps/web/src/seo/routes.ts`, `scripts/prerender.test.ts`

**Read only:** `apps/web/src/components/Seo.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T065`):

1. `pnpm --filter @plotlume/web test src/landing/LandingPage.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm exec vitest run --config scripts/vitest.config.ts scripts/prerender.test.ts` -> exit 0, output contains `Tests  3 passed (3)`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec tsc --noEmit -p tsconfig.tools.json` -> exit 0
5. `pnpm exec prettier --check apps/web/src/landing/LandingPage.tsx apps/web/src/landing/LandingPage.test.tsx apps/web/src/seo/routes.ts scripts/prerender.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`LandingPage` renders the public shell, the eleven sections in the Figma order and the footer, with the new home title "Plotlume — Charts you can commit".

## Context

Module web-landing. The SEO entry for `/` in `apps/web/src/seo/routes.ts` gets the new title, description and prerender needle, and `scripts/prerender.test.ts` expects the new needle. Seam S005 routes `/` to this page.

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
// apps/web/src/landing/ActionSection.tsx
/** Dark band: the GitHub Action config and one run of it. */
export function ActionSection();
```

```ts
// apps/web/src/landing/AgentsSection.tsx
/** "Agents can publish, not just sketch.": an agent conversation and the MCP tools it used. */
export function AgentsSection();
```

```ts
// apps/web/src/landing/ChartTypes.tsx
/** "46 chart types. Picked for your data.": a recommendation demo and the full family grid. */
export function ChartTypes();
```

```ts
// apps/web/src/landing/Comparison.tsx
/** "Where Plotlume fits.": an honest comparison with the hosted tools. */
export function Comparison();
```

```ts
// apps/web/src/landing/Destinations.tsx
/** "One chart. Every place you publish.": five destinations with the exact line to paste. */
export function Destinations();
```

```ts
// apps/web/src/landing/FinalCta.tsx
/** Closing call to action above the footer. */
export function FinalCta();
```

```ts
// apps/web/src/landing/Hero.tsx
/** Landing hero: promise, calls to action and the product window with real files. */
export function Hero();
```

```ts
// apps/web/src/landing/OpenSpec.tsx
/** "Open spec. Nothing to escape from.": a real spec file next to the MIT packages that render it. */
export function OpenSpec();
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

```ts
// apps/web/src/landing/Receipts.tsx
/** "Every finding has a receipt.": a finding traced to the rows and the server-side check. */
export function Receipts();
```

## Current state

- `apps/web/src/landing/LandingPage.tsx` does not exist yet.
- `apps/web/src/landing/LandingPage.test.tsx` does not exist yet.
- `apps/web/src/seo/routes.ts` exists; the steps below change it exactly as shown.
- `scripts/prerender.test.ts` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/LandingPage.tsx` with exactly this content:

```tsx
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { publicRouteSeo } from '../seo/routes';
import { ActionSection } from './ActionSection';
import { AgentsSection } from './AgentsSection';
import { ChartTypes } from './ChartTypes';
import { Comparison } from './Comparison';
import { Destinations } from './Destinations';
import { FinalCta } from './FinalCta';
import { Hero } from './Hero';
import { OpenSpec } from './OpenSpec';
import { Pricing } from './Pricing';
import { Questions } from './Questions';
import { Receipts } from './Receipts';

const seo = publicRouteSeo('/');

/** The marketing home page, in the Figma section order. */
export function LandingPage() {
  return (
    <PublicShell>
      <Seo
        title={seo.title}
        description={seo.description}
        path="/"
        structuredData={seo.structuredData}
      />
      <main id="main" className="landing">
        <Hero />
        <ChartTypes />
        <Destinations />
        <Receipts />
        <ActionSection />
        <AgentsSection />
        <OpenSpec />
        <Comparison />
        <Pricing />
        <Questions />
        <FinalCta />
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
```

2. Create `apps/web/src/landing/LandingPage.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { LandingPage } from './LandingPage';

describe('LandingPage', () => {
  it('renders the sections in the design order', () => {
    const { container } = renderPage(<LandingPage />);
    const sections = [...container.querySelectorAll('main > section')].map((s) =>
      s.getAttribute('aria-labelledby'),
    );
    expect(sections).toEqual([
      'hero-title',
      'chart-types-title',
      'destinations-title',
      'receipts-title',
      'action-title',
      'agents-title',
      'open-spec-title',
      'comparison-title',
      'pricing-title',
      'questions-title',
      'final-cta-title',
    ]);
    expect(screen.getByRole('heading', { level: 1, name: 'Charts you can commit.' })).toBeTruthy();
    expect(document.title).toBe('Plotlume — Charts you can commit');
  });
});
```

3. In `apps/web/src/seo/routes.ts`, replace this block (it occurs exactly once):

```ts
    title: 'Plotlume — AI Chart API for JSON & CSV',
    description:
      'Turn JSON and CSV into clear charts, grounded findings, and hosted embeds with one API request.',
    contentNeedle: 'Make your data',
```

   with this block:

```ts
    title: 'Plotlume — Charts you can commit',
    description:
      'Describe a chart, get a validated spec with checked findings, and publish files that render on GitHub Pages, READMEs, docs and agents.',
    contentNeedle: 'Charts you can commit',
```

4. In `scripts/prerender.test.ts`, replace this block (it occurs exactly once):

```ts
{ path: '/', contentNeedle: 'Make your data' }
```

   with this block:

```ts
{ path: '/', contentNeedle: 'Charts you can commit' }
```

5. Run `pnpm exec prettier --write apps/web/src/landing/LandingPage.tsx apps/web/src/landing/LandingPage.test.tsx apps/web/src/seo/routes.ts scripts/prerender.test.ts`.

## Acceptance criteria

- WHEN the behaviour in "renders the sections in the design order" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders the sections in the design order")
- WHEN the behaviour in "requires the six canonical public routes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "requires the six canonical public routes")
- WHEN the behaviour in "rejects route shells without route content or complete metadata" is exercised THE SYSTEM SHALL do what that test asserts. (test: "rejects route shells without route content or complete metadata")
- WHEN the behaviour in "accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap" is exercised THE SYSTEM SHALL do what that test asserts. (test: "accepts route-specific HTML, metadata, JSON-LD, assets, robots, and sitemap")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T065`.
The last line must be `GATE PASS T065`. On `GATE FAIL T065 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not edit `App.tsx`; seam S005 adds the route.
- Do not change any other route entry in `routes.ts`.

## Done when

- `verify.ps1 -Card T065` prints `GATE PASS T065`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T065: Assemble the landing page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
