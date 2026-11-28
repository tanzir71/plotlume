# T051: Build the chart gallery page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T051 (build), phase 8 |
| Depends on | T050 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R11 |

**Create:** `apps/web/src/pages/GalleryPage.tsx`, `apps/web/src/pages/GalleryPage.test.tsx`

**Modify:** `apps/web/src/styles.css`

**Read only:** `apps/web/src/components/PortableChart.tsx`, `apps/web/src/components/PublicShell.tsx`, `apps/web/src/theme/ThemeProvider.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T051`):

1. `pnpm --filter @plotlume/web test src/pages/GalleryPage.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/pages/GalleryPage.tsx apps/web/src/pages/GalleryPage.test.tsx apps/web/src/styles.css` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`GalleryPage` shows all 46 fixtures with `PortableChart` in the current theme, family filter tabs and a "Copy embed code" button per chart.

## Context

Module web-gallery. Uses `PortableChart` (T050), `toEmbedSnippet` from `@plotlume/render` (S001) and the existing `PublicShell`, `PublicFooter` and `useTheme`. Seam S004 adds the `/gallery` route.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_FAMILIES: readonly ['time', 'compare', 'part', 'distribution', 'relationship', 'flow', 'maps', 'numbers'];
export const CHART_FAMILY_LABELS: Readonly<Record<ChartFamily, string>>;
export const CHART_CATALOG: Record<ChartTypeV2, ChartTypeInfo>;
// packages/contracts/src/fixtures-v2.ts
export const FIXTURE_LIST_V2: readonly ChartFixtureV2[];  // 46 entries, catalog order
```

```ts
// packages/contracts/src/render-api.ts
/** `toEmbedSnippet`: HTML that renders the chart on any static page (GitHub Pages, docs, blogs). */
export type ToEmbedSnippet = (spec: unknown, options?: EmbedSnippetOptions) => string;
```

## Current state

`apps/web/src/pages/GalleryPage.tsx` does not exist yet. `apps/web/src/styles.css` ends with the existing rules; the new block goes after its last line.

## Steps

1. Create `apps/web/src/pages/GalleryPage.tsx` with exactly this content:

```tsx
import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  type ChartFamily,
} from '@plotlume/contracts/chart-catalog';
import { FIXTURE_LIST_V2 } from '@plotlume/contracts/fixtures-v2';
import { toEmbedSnippet } from '@plotlume/render';
import { useState } from 'react';

import { PortableChart } from '../components/PortableChart';
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { useTheme } from '../theme/ThemeProvider';

/** Every chart type rendered from its fixture, filterable by family, with a copyable embed snippet. */
export function GalleryPage() {
  const { resolvedTheme } = useTheme();
  const [family, setFamily] = useState<ChartFamily | 'all'>('all');
  const [copied, setCopied] = useState<string | null>(null);
  const fixtures = FIXTURE_LIST_V2.filter(
    (fixture) => family === 'all' || CHART_CATALOG[fixture.type].family === family,
  );
  const copy = async (type: string, spec: unknown) => {
    await navigator.clipboard.writeText(toEmbedSnippet(spec));
    setCopied(type);
  };
  return (
    <PublicShell>
      <main className="gallery-page">
        <section className="gallery-intro">
          <h1>{FIXTURE_LIST_V2.length} chart types. One portable spec.</h1>
          <p>
            Every chart here is drawn by the Plotlume renderer from plain JSON. Copy the embed code
            to show it on any static page, including GitHub Pages.
          </p>
        </section>
        <div className="gallery-filters" role="tablist" aria-label="Chart families">
          {(['all', ...CHART_FAMILIES] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={family === id}
              onClick={() => setFamily(id)}
            >
              {id === 'all' ? 'All' : CHART_FAMILY_LABELS[id]}
            </button>
          ))}
        </div>
        <div className="gallery-grid">
          {fixtures.map((fixture) => (
            <article key={fixture.type} className="gallery-card">
              <h2>{CHART_CATALOG[fixture.type].label}</h2>
              <p>{CHART_CATALOG[fixture.type].useWhen}</p>
              <PortableChart
                spec={fixture.spec}
                theme={resolvedTheme}
                idPrefix={`gallery-${fixture.type}`}
              />
              <button
                type="button"
                className="button secondary small"
                onClick={() => void copy(fixture.type, fixture.spec)}
              >
                {copied === fixture.type ? 'Copied' : 'Copy embed code'}
              </button>
            </article>
          ))}
        </div>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
```

2. Create `apps/web/src/pages/GalleryPage.test.tsx` with exactly this content:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AuthRuntimeProvider } from '../auth/AuthRuntime';
import { ThemeProvider } from '../theme/ThemeProvider';
import { GalleryPage } from './GalleryPage';

function renderGallery() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <AuthRuntimeProvider value={{ status: 'unconfigured' }}>
          <GalleryPage />
        </AuthRuntimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('GalleryPage', () => {
  it('renders all 46 chart types', () => {
    renderGallery();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '46 chart types. One portable spec.',
    );
    expect(document.querySelectorAll('.gallery-card')).toHaveLength(46);
    expect(screen.getByTestId('portable-chart-sankey')).toBeTruthy();
  });

  it('filters by family', () => {
    renderGallery();
    fireEvent.click(screen.getByRole('tab', { name: 'Maps' }));
    expect(document.querySelectorAll('.gallery-card')).toHaveLength(4);
    expect(screen.getByRole('tab', { name: 'Maps' }).getAttribute('aria-selected')).toBe('true');
  });

  it('copies the embed snippet', async () => {
    renderGallery();
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy embed code' })[0]!);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy());
    const written = (
      navigator.clipboard.writeText as unknown as { mock: { calls: string[][] } }
    ).mock.calls.at(-1)?.[0];
    expect(written).toContain('<plotlume-chart>');
  });
});
```

3. Append this block to the end of `apps/web/src/styles.css` (one empty line before it):

```css
/* Chart gallery (portable renderer) */
.gallery-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 48px 24px 80px;
}

.gallery-intro h1 {
  margin: 0 0 12px;
}

.gallery-intro p {
  max-width: 640px;
  margin: 0;
  color: var(--muted-foreground);
}

.gallery-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 32px 0 24px;
}

.gallery-filters button {
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--foreground);
  padding: 6px 14px;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.gallery-filters button[aria-selected='true'] {
  border-color: var(--primary);
  color: var(--primary-strong);
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 24px;
}

.gallery-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--card);
  padding: 16px;
}

.gallery-card h2 {
  margin: 0;
  font-size: 16px;
}

.gallery-card p {
  margin: 0;
  color: var(--muted-foreground);
  font-size: 13px;
}

.gallery-card .button {
  align-self: flex-start;
}

.portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}

.portable-chart-error {
  color: var(--muted-foreground);
  font-size: 13px;
}
```

4. Run `pnpm exec prettier --write apps/web/src/pages/GalleryPage.tsx`.

5. Run `pnpm exec prettier --write apps/web/src/pages/GalleryPage.test.tsx`.

6. Run `pnpm exec prettier --write apps/web/src/styles.css`.

7. Run the gate (see Verify).

## Acceptance criteria

- WHEN the gallery is used as in "renders all 46 chart types" THE SYSTEM SHALL behave as the test asserts. (test: "renders all 46 chart types")
- WHEN the gallery is used as in "filters by family" THE SYSTEM SHALL behave as the test asserts. (test: "filters by family")
- WHEN the gallery is used as in "copies the embed snippet" THE SYSTEM SHALL behave as the test asserts. (test: "copies the embed snippet")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T051`.
The last line must be `GATE PASS T051`. On `GATE FAIL T051 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit existing rules in `styles.css`; only append the block.
- Do not edit `App.tsx`; seam S004 adds the route.

## Done when

- `verify.ps1 -Card T051` prints `GATE PASS T051`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T051: Build the chart gallery page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
