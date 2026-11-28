# T064: Build the closing call to action

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T064 (build), phase 9 |
| Depends on | T063 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/FinalCta.tsx`, `apps/web/src/landing/final-cta.css`, `apps/web/src/landing/FinalCta.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T064`):

1. `pnpm --filter @plotlume/web test src/landing/FinalCta.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/FinalCta.tsx apps/web/src/landing/final-cta.css apps/web/src/landing/FinalCta.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The landing page ends with "Your next chart is one commit away." and links to the studio and the docs.

## Context

Module web-landing. Uses `ButtonLink` and `Container` from the design foundation.

## Contracts (do not modify)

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

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });
```

## Current state

- `apps/web/src/landing/FinalCta.tsx` does not exist yet.
- `apps/web/src/landing/final-cta.css` does not exist yet.
- `apps/web/src/landing/FinalCta.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/FinalCta.tsx` with exactly this content:

```tsx
import { ArrowRight } from 'lucide-react';

import { ButtonLink, Container } from '../design/ui';
import './final-cta.css';

/** Closing call to action above the footer. */
export function FinalCta() {
  return (
    <section className="lp-final-cta" aria-labelledby="final-cta-title">
      <Container className="lp-final-cta-inner">
        <h2 id="final-cta-title" className="pl-display-l">
          Your next chart
          <br />
          is one commit away.
        </h2>
        <div className="lp-final-cta-actions">
          <ButtonLink to="/app/studio" icon={<ArrowRight size={16} aria-hidden="true" />}>
            Open the studio
          </ButtonLink>
          <ButtonLink to="/docs" variant="secondary">
            Read the docs
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/final-cta.css` with exactly this content:

```css
.lp-final-cta {
  padding: 96px 0;
  border-top: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.lp-final-cta-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
}
.lp-final-cta h2 {
  margin: 0;
}
.lp-final-cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 960px) {
  .lp-final-cta {
    padding: 64px 0;
  }
}
```

3. Create `apps/web/src/landing/FinalCta.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { FinalCta } from './FinalCta';

describe('FinalCta', () => {
  it('closes with the studio and docs links', () => {
    renderPage(<FinalCta />);
    expect(
      screen.getByRole('heading', { name: /Your next chart\s*is one commit away\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: /Open the studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('link', { name: 'Read the docs' }).getAttribute('href')).toBe('/docs');
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/FinalCta.tsx apps/web/src/landing/final-cta.css apps/web/src/landing/FinalCta.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "closes with the studio and docs links" is exercised THE SYSTEM SHALL do what that test asserts. (test: "closes with the studio and docs links")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T064`.
The last line must be `GATE PASS T064`. On `GATE FAIL T064 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T064` prints `GATE PASS T064`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T064: Build the closing call to action
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
