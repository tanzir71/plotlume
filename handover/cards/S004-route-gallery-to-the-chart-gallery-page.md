# S004: Route /gallery to the chart gallery page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S004 (seam), phase 8 |
| Depends on | T051 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S004: web-gallery -> web-app (register): GalleryPage |
| Requirements | R11 |

**Create:** `apps/web/src/gallery-route.test.tsx`

**Modify:** `apps/web/src/App.tsx`

**Read only:** `apps/web/src/pages/GalleryPage.tsx`, `apps/web/src/App.test.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S004`):

1. `pnpm --filter @plotlume/web test src/gallery-route.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web test` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/App.tsx apps/web/src/gallery-route.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Visiting `/gallery` in the web app shows the chart gallery with noindex metadata.

## Context

Seam web-gallery → web-app (register). Card T051 built `GalleryPage`. Routes live in `AppRoutes` in `apps/web/src/App.tsx`; the anchors sit after the last page import and before the `/404` route.

## Contracts (do not modify)

```tsx
// apps/web/src/pages/GalleryPage.tsx
export function GalleryPage(): JSX.Element;
// apps/web/src/components/Seo.tsx (existing)
<Seo title description path noindex structuredData />
```

## Touch list

### apps/web/src/App.tsx (modify)

Anchor: `// @seam:web-imports`

Insert directly above the anchor:

```tsx
import { GalleryPage } from './pages/GalleryPage';
```

Before:

```tsx
import { PricingPage } from './pages/PricingPage';
import { SeoLandingPage } from './pages/SeoLandingPage';
// @seam:web-imports
```

After:

```tsx
import { PricingPage } from './pages/PricingPage';
import { SeoLandingPage } from './pages/SeoLandingPage';
import { GalleryPage } from './pages/GalleryPage';
// @seam:web-imports
```

### apps/web/src/App.tsx (modify)

Anchor: `{/* @seam:web-routes */}`

Insert directly above the anchor:

```tsx
      <Route
        path="/gallery"
        element={
          <>
            <Seo
              title="Chart gallery — Plotlume"
              description="46 portable chart types rendered from one JSON spec."
              path="/gallery"
              noindex
              structuredData={[]}
            />
            <GalleryPage />
          </>
        }
      />
```

Before:

```tsx
        element={dashboard('/app/billing', 'Billing', <BillingPage config={config} />)}
      />
      {/* @seam:web-routes */}
```

After:

```tsx
        element={dashboard('/app/billing', 'Billing', <BillingPage config={config} />)}
      />
      <Route
        path="/gallery"
        element={
          <>
            <Seo
              title="Chart gallery — Plotlume"
              description="46 portable chart types rendered from one JSON spec."
              path="/gallery"
              noindex
              structuredData={[]}
            />
            <GalleryPage />
          </>
        }
      />
      {/* @seam:web-routes */}
```

### apps/web/src/gallery-route.test.tsx (create)

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App';
import type { RuntimeConfig } from './config/runtime';

const fixtureConfig: RuntimeConfig = {
  previewMode: 'fixture',
  apiBaseUrl: null,
  billingEnabled: false,
  clerkPublishableKey: null,
  checkoutUrls: { starter: null, growth: null, scale: null },
};

describe('/gallery route', () => {
  it('serves the chart gallery with noindex metadata', async () => {
    window.history.pushState({}, '', '/gallery');
    render(<App config={fixtureConfig} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '46 chart types. One portable spec.',
    );
    expect(document.querySelectorAll('[data-pl-mark]').length).toBeGreaterThan(500);
    await waitFor(() => expect(document.title).toBe('Chart gallery — Plotlume'));
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex,nofollow',
    );
  });
});
```

## Steps

1. Open `apps/web/src/App.tsx`. Insert the code from the touch list directly above `// @seam:web-imports`. Keep the anchor line.
2. Open `apps/web/src/App.tsx`. Insert the code from the touch list directly above `{/* @seam:web-routes */}`. Keep the anchor line.
3. Create `apps/web/src/gallery-route.test.tsx` exactly as given in the touch list.
4. Run `pnpm exec prettier --write apps/web/src/App.tsx`.
5. Run `pnpm exec prettier --write apps/web/src/gallery-route.test.tsx`.
6. Run the gate (see Verify).

## Acceptance criteria

- WHEN a visitor opens /gallery THE SYSTEM SHALL render the gallery with noindex metadata. (test: "serves the chart gallery with noindex metadata")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S004`.
The last line must be `GATE PASS S004`. If it prints `GATE FAIL S004 scope`, you changed a file
or line outside the touch list: undo that change.

## Do NOT

- Do not change any line other than the insertions in the touch list.
- Do not move, rename or delete any `@seam:` anchor line.
- Do not edit the producer's or the consumer's module code beyond the touch list.
- Do not edit contract files, package manifests or lockfiles.

## Done when

- `verify.ps1 -Card S004` prints `GATE PASS S004`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S004: Route /gallery to the chart gallery page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
