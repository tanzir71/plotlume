# T086: Build the data sources page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T086 (build), phase 13 |
| Depends on | T085 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R19 |

**Create:** `apps/web/src/distribution/DataSourcesPage.tsx`, `apps/web/src/distribution/data-sources.css`, `apps/web/src/distribution/DataSourcesPage.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T086`):

1. `pnpm --filter @plotlume/web test src/distribution/DataSourcesPage.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/distribution/DataSourcesPage.tsx apps/web/src/distribution/data-sources.css apps/web/src/distribution/DataSourcesPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/app/data` lists one row per chart origin (upload, repository or API) with the charts that use it, and links to the studio to upload data.

## Context

Module web-distribution. Raw rows are never stored, so the page lists origins only, derived from the sample library.

## Contracts (do not modify)

```ts
// apps/web/src/design/samples.ts
export const LIBRARY_CHARTS: readonly LibraryChart[];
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

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/distribution/DataSourcesPage.tsx` does not exist yet.
- `apps/web/src/distribution/data-sources.css` does not exist yet.
- `apps/web/src/distribution/DataSourcesPage.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/distribution/DataSourcesPage.tsx` with exactly this content:

```tsx
import { FileText, Upload } from 'lucide-react';

import { LIBRARY_CHARTS } from '../design/samples';
import { ButtonLink, Tag } from '../design/ui';
import './data-sources.css';

export interface DataSource {
  readonly path: string;
  readonly kind: 'Upload' | 'Repository' | 'API';
  readonly charts: readonly string[];
}

/** Data sources derived from where the library's charts came from, one row per distinct origin. */
export function dataSources(): DataSource[] {
  const byPath = new Map<string, DataSource>();
  for (const chart of LIBRARY_CHARTS) {
    const path = chart.origin;
    const kind: DataSource['kind'] = path.startsWith('POST')
      ? 'API'
      : path.includes(' · ')
        ? 'Repository'
        : 'Upload';
    const existing = byPath.get(path);
    byPath.set(path, { path, kind, charts: [...(existing?.charts ?? []), chart.title] });
  }
  return [...byPath.values()];
}

/** Data sources at /app/data: where each chart's rows come from. Raw rows are not stored, so this lists origins only. */
export function DataSourcesPage() {
  const sources = dataSources();
  return (
    <main id="main" className="ds-page">
      <div className="ds-head">
        <div>
          <p className="ds-eyebrow">
            <Tag tone="brand">Preview</Tag>
            <span className="pl-body-s pl-muted">Sample sources.</span>
          </p>
          <h1 className="pl-h1">Data sources</h1>
          <p className="pl-body-m pl-muted">
            Where each chart’s rows come from. Plotlume keeps the chart’s transformed data, never
            the raw file.
          </p>
        </div>
        <ButtonLink to="/app/studio" icon={<Upload size={15} aria-hidden="true" />}>
          Upload data
        </ButtonLink>
      </div>
      <ul className="ds-list pl-card">
        {sources.map((source) => (
          <li key={source.path}>
            <FileText size={16} aria-hidden="true" />
            <div>
              <span className="pl-mono-m">{source.path}</span>
              <span className="pl-body-s pl-muted">{source.charts.join(', ')}</span>
            </div>
            <Tag>{source.kind}</Tag>
          </li>
        ))}
      </ul>
    </main>
  );
}
```

2. Create `apps/web/src/distribution/data-sources.css` with exactly this content:

```css
.ds-page {
  padding: 32px 40px 48px;
}
.ds-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 24px;
}
.ds-head h1 {
  margin: 12px 0 8px;
}
.ds-head p {
  margin: 0;
}
.ds-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ds-list li {
  display: grid;
  grid-template-columns: 20px 1fr auto;
  gap: 12px;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.ds-list li:last-child {
  border-bottom: 0;
}
.ds-list li > div {
  display: grid;
  gap: 2px;
}

@media (max-width: 760px) {
  .ds-page {
    padding: 20px 16px;
  }
  .ds-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
.ds-eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
}
```

3. Create `apps/web/src/distribution/DataSourcesPage.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LIBRARY_CHARTS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { DataSourcesPage, dataSources } from './DataSourcesPage';

describe('DataSourcesPage', () => {
  it('lists one row per chart origin', () => {
    const { container } = renderPage(<DataSourcesPage />, '/app/data');
    const sources = dataSources();
    expect(container.querySelectorAll('.ds-list li')).toHaveLength(sources.length);
    expect(sources.reduce((sum, source) => sum + source.charts.length, 0)).toBe(
      LIBRARY_CHARTS.length,
    );
    expect(sources.find((source) => source.path === 'POST /v1/charts')?.kind).toBe('API');
    expect(screen.getByRole('link', { name: /Upload data/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/distribution/DataSourcesPage.tsx apps/web/src/distribution/data-sources.css apps/web/src/distribution/DataSourcesPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "lists one row per chart origin" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists one row per chart origin")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T086`.
The last line must be `GATE PASS T086`. On `GATE FAIL T086 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T086` prints `GATE PASS T086`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T086: Build the data sources page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
