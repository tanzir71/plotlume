# T083: Build the charts library page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T083 (build), phase 12 |
| Depends on | T082 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R18 |

**Create:** `apps/web/src/library/LibraryPage.tsx`, `apps/web/src/library/library.css`, `apps/web/src/library/LibraryPage.test.tsx`

**Modify:** none

**Read only:** `apps/web/src/app/AccountPages.tsx`, `apps/web/src/config/runtime.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T083`):

1. `pnpm --filter @plotlume/web test src/library/LibraryPage.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/library/LibraryPage.tsx apps/web/src/library/library.css apps/web/src/library/LibraryPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

In fixture mode `/app/charts` lists the library charts with thumbnail, source, version, access, findings and update time, filters by source and search, and flags the chart with a failed finding. Live mode keeps the existing chart history page.

## Context

Module web-library. Live mode renders `ChartsPage` from `AccountPages.tsx` until a library API exists. Seam S009 routes `/app/charts` here.

## Contracts (do not modify)

```ts
// apps/web/src/app/AccountPages.tsx
export function ChartsPage({ config }: { config: RuntimeConfig });
```

```ts
// apps/web/src/config/runtime.ts
export interface RuntimeConfig {
  previewMode: 'fixture' | 'live';
  apiBaseUrl: string | null;
  billingEnabled: boolean;
  clerkPublishableKey: string | null;
  checkoutUrls: {
    starter: string | null;
    growth: string | null;
    scale: string | null;
  };
}
```

```ts
// apps/web/src/design/samples.ts
export const LIBRARY_CHARTS: readonly LibraryChart[];

export type ChartAccess = 'Unlisted' | 'Public' | 'Private' | 'Draft';

export type ChartSource = 'Studio' | 'Action' | 'API' | 'Agent';

export interface LibraryChart {
  readonly id: string;
  readonly title: string;
  readonly origin: string;
  readonly source: ChartSource;
  readonly version: number;
  readonly access: ChartAccess;
  /** Verified and total findings; null for drafts. */
  readonly findings: { readonly verified: number; readonly total: number } | null;
  readonly updated: string;
  readonly thumbnail: 'line' | 'bar';
}
```

```ts
// apps/web/src/design/thumbs.tsx
/** Renders at the fixed 240×150 thumbnail size; `.pl-thumb svg` scales it to the cell width. */
export function ChartThumb({ type }: { type: ChartTypeV2 });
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

/** Segmented control (Figma "Segment"): one pressed button at a time. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'm',
}: {
  label: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'm' | 's';
});
```

## Current state

- `apps/web/src/library/LibraryPage.tsx` does not exist yet.
- `apps/web/src/library/library.css` does not exist yet.
- `apps/web/src/library/LibraryPage.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/library/LibraryPage.tsx` with exactly this content:

```tsx
import {
  Bot,
  Check,
  GitBranch,
  Globe,
  Link2,
  LineChart,
  Lock,
  Pencil,
  Plus,
  Search,
  Terminal,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ChartsPage } from '../app/AccountPages';
import type { RuntimeConfig } from '../config/runtime';
import {
  LIBRARY_CHARTS,
  type ChartAccess,
  type ChartSource,
  type LibraryChart,
} from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { ButtonLink, Segmented } from '../design/ui';
import './library.css';

type SourceFilter = 'all' | ChartSource;

const SOURCE_ICONS: Readonly<Record<ChartSource, typeof LineChart>> = {
  Studio: LineChart,
  Action: GitBranch,
  API: Terminal,
  Agent: Bot,
};

const ACCESS_ICONS: Readonly<Record<ChartAccess, typeof Globe>> = {
  Unlisted: Link2,
  Public: Globe,
  Private: Lock,
  Draft: Pencil,
};

/** Charts in the fixture library whose title or origin contains `query` and whose source matches. */
export function filterCharts(
  charts: readonly LibraryChart[],
  source: SourceFilter,
  query: string,
): LibraryChart[] {
  const needle = query.trim().toLowerCase();
  return charts.filter(
    (chart) =>
      (source === 'all' || chart.source === source) &&
      (!needle || `${chart.title} ${chart.origin}`.toLowerCase().includes(needle)),
  );
}

/** The Charts library at /app/charts. Live mode keeps the chart history page until the library API exists. */
export function LibraryPage({ config }: { config: RuntimeConfig }) {
  if (config.previewMode === 'live') return <ChartsPage config={config} />;
  return <FixtureLibrary />;
}

function FixtureLibrary() {
  const [source, setSource] = useState<SourceFilter>('all');
  const [query, setQuery] = useState('');
  const charts = filterCharts(LIBRARY_CHARTS, source, query);
  const flagged = LIBRARY_CHARTS.find(
    (chart) => chart.findings && chart.findings.verified < chart.findings.total,
  );
  return (
    <main id="main" className="lib-page">
      <div className="lib-head">
        <h1 className="pl-h1">Charts</h1>
        <label className="lib-search">
          <Search size={15} aria-hidden="true" />
          <input
            aria-label="Search charts and data"
            placeholder="Search charts and data"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <ButtonLink to="/app/studio" icon={<Plus size={15} aria-hidden="true" />}>
          New chart
        </ButtonLink>
      </div>
      <div className="lib-filters">
        <Segmented
          label="Source"
          size="s"
          value={source}
          onChange={setSource}
          options={[
            { value: 'all', label: 'All' },
            { value: 'Studio', label: 'Studio' },
            { value: 'Action', label: 'Action' },
            { value: 'Agent', label: 'Agents' },
            { value: 'API', label: 'API' },
          ]}
        />
        <span className="pl-body-s pl-faint">Sorted by last updated</span>
      </div>
      <div className="lib-table-wrap pl-card">
        <table className="lib-table">
          <thead>
            <tr>
              <th scope="col">Chart</th>
              <th scope="col">Source</th>
              <th scope="col">Version</th>
              <th scope="col">Access</th>
              <th scope="col">Findings</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {charts.map((chart) => {
              const SourceIcon = SOURCE_ICONS[chart.source];
              const AccessIcon = ACCESS_ICONS[chart.access];
              const partial = chart.findings && chart.findings.verified < chart.findings.total;
              return (
                <tr key={chart.id}>
                  <td>
                    <Link to="/app/studio?sample=signups" className="lib-chart">
                      <ChartThumb type={chart.thumbnail} />
                      <span>
                        <strong>{chart.title}</strong>
                        <span className="pl-mono-s pl-faint">{chart.origin}</span>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <span className="lib-cell">
                      <SourceIcon size={14} aria-hidden="true" /> {chart.source}
                    </span>
                  </td>
                  <td className="pl-mono-s">v{chart.version}</td>
                  <td>
                    <span className="lib-cell">
                      <AccessIcon size={14} aria-hidden="true" /> {chart.access}
                    </span>
                  </td>
                  <td>
                    {chart.findings ? (
                      <span className="lib-cell" data-tone={partial ? 'warning' : 'positive'}>
                        {partial ? (
                          <TriangleAlert size={14} aria-hidden="true" />
                        ) : (
                          <Check size={14} aria-hidden="true" />
                        )}
                        {`${chart.findings.verified} of ${chart.findings.total}`}
                      </span>
                    ) : (
                      <span className="pl-faint">—</span>
                    )}
                  </td>
                  <td className="pl-body-s pl-muted">{chart.updated}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {charts.length === 0 ? (
          <p className="lib-empty pl-body-s pl-muted">
            No charts match. Try another source or search.
          </p>
        ) : null}
      </div>
      {flagged ? (
        <p className="lib-flag pl-body-s" role="note">
          <TriangleAlert size={14} aria-hidden="true" />
          {`“${flagged.title}” has a finding that failed its check. It is hidden from embeds until you review it.`}
          <Link to="/app/studio?state=flagged">Review</Link>
        </p>
      ) : null}
    </main>
  );
}
```

2. Create `apps/web/src/library/library.css` with exactly this content:

```css
.lib-page {
  padding: 32px 40px 48px;
}
.lib-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}
.lib-head h1 {
  margin: 0 auto 0 0;
}
.lib-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 260px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  color: var(--pl-text-3);
}
.lib-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--pl-text);
  font: inherit;
  font-size: 14px;
}
.lib-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.lib-table-wrap {
  overflow-x: auto;
}
.lib-table {
  width: 100%;
  min-width: 860px;
  border-collapse: collapse;
  font-size: 14px;
}
.lib-table th {
  padding: 12px 16px;
  border-bottom: 1px solid var(--pl-border);
  background: var(--pl-canvas);
  color: var(--pl-text-3);
  font-size: 12px;
  font-weight: 400;
  text-align: left;
}
.lib-table td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--pl-border);
  vertical-align: middle;
}
.lib-table tbody tr:last-child td {
  border-bottom: 0;
}
.lib-chart {
  display: grid;
  grid-template-columns: 80px 1fr;
  gap: 14px;
  align-items: center;
  color: var(--pl-text);
  text-decoration: none;
}
.lib-chart > span {
  display: grid;
  gap: 2px;
}
.lib-chart strong {
  font-weight: 500;
}
.lib-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--pl-text-2);
}
.lib-cell[data-tone='positive'] svg {
  color: var(--pl-positive);
}
.lib-cell[data-tone='warning'] {
  color: var(--pl-warning);
}
.lib-empty {
  margin: 0;
  padding: 24px;
}
.lib-flag {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  color: var(--pl-text-2);
}
.lib-flag svg {
  color: var(--pl-warning);
}
.lib-flag a {
  color: var(--pl-brand);
}

@media (max-width: 760px) {
  .lib-page {
    padding: 20px 16px;
  }
  .lib-head {
    flex-wrap: wrap;
  }
  .lib-search {
    order: 3;
    width: 100%;
  }
}
```

3. Create `apps/web/src/library/LibraryPage.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { resolveRuntimeConfig } from '../config/runtime';
import { LIBRARY_CHARTS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { filterCharts, LibraryPage } from './LibraryPage';

const fixture = resolveRuntimeConfig({
  VITE_PREVIEW_MODE: 'fixture',
  VITE_API_BASE_URL: undefined,
  VITE_BILLING_ENABLED: undefined,
});

describe('LibraryPage', () => {
  it('lists every fixture chart with source, access and findings', () => {
    const { container } = renderPage(<LibraryPage config={fixture} />, '/app/charts');
    expect(screen.getByRole('heading', { level: 1, name: 'Charts' })).toBeTruthy();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(LIBRARY_CHARTS.length);
    expect(screen.getByRole('link', { name: /New chart/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('note').textContent).toContain('has a finding that failed its check');
    expect(screen.getByRole('link', { name: 'Review' }).getAttribute('href')).toBe(
      '/app/studio?state=flagged',
    );
  });

  it('filters by source and search', () => {
    const { container } = renderPage(<LibraryPage config={fixture} />, '/app/charts');
    fireEvent.click(screen.getByRole('button', { name: 'Action' }));
    expect(container.querySelectorAll('tbody tr')).toHaveLength(
      filterCharts(LIBRARY_CHARTS, 'Action', '').length,
    );
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Search charts and data' }), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText(/No charts match/)).toBeTruthy();
  });

  it('matches titles and origins case-insensitively', () => {
    expect(filterCharts(LIBRARY_CHARTS, 'all', 'LATENCY').map((chart) => chart.id)).toEqual([
      'p95r',
    ]);
    expect(
      filterCharts(LIBRARY_CHARTS, 'Studio', '').every((chart) => chart.source === 'Studio'),
    ).toBe(true);
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/library/LibraryPage.tsx apps/web/src/library/library.css apps/web/src/library/LibraryPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "lists every fixture chart with source, access and findings" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists every fixture chart with source, access and findings")
- WHEN the behaviour in "filters by source and search" is exercised THE SYSTEM SHALL do what that test asserts. (test: "filters by source and search")
- WHEN the behaviour in "matches titles and origins case-insensitively" is exercised THE SYSTEM SHALL do what that test asserts. (test: "matches titles and origins case-insensitively")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T083`.
The last line must be `GATE PASS T083`. On `GATE FAIL T083 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not edit `AccountPages.tsx` or `App.tsx`.

## Done when

- `verify.ps1 -Card T083` prints `GATE PASS T083`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T083: Build the charts library page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
