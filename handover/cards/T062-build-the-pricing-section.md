# T062: Build the pricing section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T062 (build), phase 9 |
| Depends on | T061 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/Pricing.tsx`, `apps/web/src/landing/pricing.css`, `apps/web/src/landing/Pricing.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T062`):

1. `pnpm --filter @plotlume/web test src/landing/Pricing.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/Pricing.tsx apps/web/src/landing/pricing.css apps/web/src/landing/Pricing.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "Free to render. Pay for the AI." section shows the free start and the three prepaid credit packs sold today (Starter, Growth, Scale), with no monthly plan.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file. Credit multipliers come from the billing contract (`MODE_CREDIT_MULTIPLIERS`). `headingLevel={1}` is used later by the pricing page.

## Contracts (do not modify)

```ts
// packages/contracts/src/billing.ts
export const MODE_CREDIT_MULTIPLIERS = Object.freeze({ flash: 1, pro: 4 } as const);
```

```ts
// apps/web/src/design/samples.ts
/** Credit packs sold today (prepaid, no subscription). */
export const CREDIT_PACKS = …;
```

```ts
// apps/web/src/design/ui.tsx
export function ButtonLink({
  to,
  href,
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
}: ButtonLinkProps);

/** List item with a check (positive), a warning triangle, or a cross (muted). */
export function CheckItem({
  tone = 'positive',
  children,
}: {
  tone?: CheckTone;
  children: ReactNode;
});

export function CheckList({ children, className }: { children: ReactNode; className?: string });

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });
```

## Current state

- `apps/web/src/landing/Pricing.tsx` does not exist yet.
- `apps/web/src/landing/pricing.css` does not exist yet.
- `apps/web/src/landing/Pricing.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/Pricing.tsx` with exactly this content:

```tsx
import { MODE_CREDIT_MULTIPLIERS } from '@plotlume/contracts/billing';

import { CREDIT_PACKS } from '../design/samples';
import { ButtonLink, CheckItem, CheckList, Container } from '../design/ui';
import './pricing.css';

export const FREE_POINTS = [
  'Open-source renderer and spec',
  'SVG, HTML, JSON and Mermaid exports',
  'Embeds that never call the API',
  '50 free trial credits',
] as const;

/** "Free to render. Pay for the AI.": the free start and the prepaid credit packs sold today. */
export function Pricing({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section className="lp-pricing" id="pricing" aria-labelledby="pricing-title">
      <Container>
        <Heading id="pricing-title" className="pl-display-m lp-pricing-title">
          Free to render. Pay for the AI.
        </Heading>
        <p className="pl-body-l pl-muted lp-pricing-lead">
          Showing a chart you own never costs anything. Credits pay for generation and edits. No
          subscription.
        </p>
        <div className="lp-pricing-grid pl-card">
          <article className="lp-pricing-card">
            <h3 className="pl-label-m">Free</h3>
            <p className="lp-pricing-price">
              <span className="pl-display-m">$0</span>{' '}
              <span className="pl-body-s pl-faint">forever</span>
            </p>
            <p className="pl-body-s pl-muted">For READMEs, docs and side projects.</p>
            <CheckList>
              {FREE_POINTS.map((point) => (
                <CheckItem key={point}>{point}</CheckItem>
              ))}
            </CheckList>
            <ButtonLink to="/app/studio" variant="secondary">
              Start free
            </ButtonLink>
          </article>
          <article className="lp-pricing-card is-packs">
            <h3 className="pl-label-m">Credit packs</h3>
            <p className="lp-pricing-price">
              <span className="pl-display-m">$9</span>{' '}
              <span className="pl-body-s pl-faint">and up, one-off</span>
            </p>
            <p className="pl-body-s pl-muted">For bursts of work, no subscription.</p>
            <dl className="lp-pricing-packs">
              {CREDIT_PACKS.map((pack) => (
                <div key={pack.name}>
                  <dt>{pack.name}</dt>
                  <dd className="pl-mono-s">
                    <span>{pack.credits}</span> · <span>{pack.price}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="pl-body-s pl-faint">
              Flash mode uses {MODE_CREDIT_MULTIPLIERS.flash}× credits, Pro mode{' '}
              {MODE_CREDIT_MULTIPLIERS.pro}×.
            </p>
            <ButtonLink to="/app/billing">Buy credits</ButtonLink>
          </article>
        </div>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/pricing.css` with exactly this content:

```css
.lp-pricing {
  padding: 112px 0;
  border-top: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.lp-pricing-title {
  margin: 0 0 16px;
}
.lp-pricing-lead {
  max-width: 560px;
  margin: 0 0 48px;
}
.lp-pricing-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
}
.lp-pricing-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 28px;
}
.lp-pricing-card + .lp-pricing-card {
  border-left: 1px solid var(--pl-border);
}
.lp-pricing-card.is-packs {
  box-shadow: inset 0 2px 0 var(--pl-brand);
}
.lp-pricing-card h3,
.lp-pricing-card p {
  margin: 0;
}
.lp-pricing-card .pl-btn {
  margin-top: auto;
}
.lp-pricing-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.lp-pricing-packs {
  display: grid;
  gap: 10px;
  margin: 0;
  padding-top: 14px;
  border-top: 1px solid var(--pl-border);
}
.lp-pricing-packs div {
  display: flex;
  justify-content: space-between;
}
.lp-pricing-packs dt {
  font-size: 14px;
}
.lp-pricing-packs dd {
  margin: 0;
  color: var(--pl-text-2);
}

@media (max-width: 760px) {
  .lp-pricing {
    padding: 56px 0;
  }
  .lp-pricing-grid {
    grid-template-columns: 1fr;
  }
  .lp-pricing-card + .lp-pricing-card {
    border-top: 1px solid var(--pl-border);
    border-left: 0;
  }
}
```

3. Create `apps/web/src/landing/Pricing.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { Pricing } from './Pricing';

describe('Pricing', () => {
  it('shows the free start and the three prepaid packs without a subscription', () => {
    const { container } = renderPage(<Pricing />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
    expect(screen.getByText('50 free trial credits')).toBeTruthy();
    for (const copy of ['1,000 credits', '$29', '4,000 credits', '$79', '12,000 credits']) {
      expect(screen.getByText(copy)).toBeTruthy();
    }
    expect(screen.getAllByText('$9')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Start free' }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('link', { name: 'Buy credits' }).getAttribute('href')).toBe(
      '/app/billing',
    );
    expect(container.textContent).toContain('Flash mode uses 1× credits, Pro mode 4×.');
    expect(container.textContent).not.toMatch(/per month|\/mo/);
  });

  it('uses a level-one heading on the pricing page', () => {
    renderPage(<Pricing headingLevel={1} />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeTruthy();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/Pricing.tsx apps/web/src/landing/pricing.css apps/web/src/landing/Pricing.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the free start and the three prepaid packs without a subscription" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the free start and the three prepaid packs without a subscription")
- WHEN the behaviour in "uses a level-one heading on the pricing page" is exercised THE SYSTEM SHALL do what that test asserts. (test: "uses a level-one heading on the pricing page")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T062`.
The last line must be `GATE PASS T062`. On `GATE FAIL T062 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T062` prints `GATE PASS T062`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T062: Build the pricing section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
