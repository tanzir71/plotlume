# T069: Build the chart type page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T069 (build), phase 10 |
| Depends on | T068 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R15 |

**Create:** `apps/web/src/charts/ChartTypePage.tsx`, `apps/web/src/charts/chart-type-page.css`, `apps/web/src/charts/ChartTypePage.test.tsx`

**Modify:** none

**Read only:** `apps/web/src/pages/NotFoundPage.tsx`, `apps/web/src/seo/routes.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T069`):

1. `pnpm --filter @plotlume/web test src/charts/ChartTypePage.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/charts/ChartTypePage.tsx apps/web/src/charts/chart-type-page.css apps/web/src/charts/ChartTypePage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/charts/<type>` shows the breadcrumb, the type name, the lead, "Make a <type> chart" and "Copy spec", the live fixture chart with Data table and Dark mode switches, and the Use it when, Pick something else and Data shape guidance. Unknown types show the 404 page.

## Context

Module web-charts. Uses `FIXTURES_V2` for the live chart, `toCanonicalJson` for Copy spec, `publicRouteSeo` (T068) for metadata and `ToggleField` from the design foundation. Seam S006 adds the route.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;

export const CHART_FAMILY_LABELS: Readonly<Record<ChartFamily, string>>;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];

export type ChartTypeV2 = keyof typeof CHART_CATALOG;
```

```ts
// packages/contracts/src/fixtures-v2.ts
export const FIXTURES_V2: Readonly<Record<ChartTypeV2, ChartFixtureV2>>;
```

```ts
// packages/contracts/src/render-api.ts
/** `toCanonicalJson`: the validated spec as JSON with object keys sorted, two-space indent, trailing newline. */
export type ToCanonicalJson = (spec: unknown) => string;
```

```ts
// apps/web/src/components/PortableChart.tsx
/** Renders a v2 spec with the portable SVG renderer. Shows the error message instead of throwing. */
export function PortableChart({
  spec,
  theme,
  width = 560,
  height = 360,
  chrome = 'full',
  idPrefix = 'pc',
}: PortableChartProps);
```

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

/** Copies `text` to the clipboard; the label turns into "Copied" for two seconds. */
export function CopyButton({
  text,
  label = 'Copy',
  iconOnly = false,
}: {
  text: string;
  label?: string;
  iconOnly?: boolean;
});

/** A switch with its label shown next to it; clicking the text flips the switch. */
export function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
});
```

```ts
// apps/web/src/pages/NotFoundPage.tsx
export function NotFoundPage();
```

```ts
// apps/web/src/seo/routes.ts
export function publicRouteSeo(path: string): RouteSeo;
```

```ts
// apps/web/src/charts/content.ts
/** Page copy per chart type: a lead sentence and two "pick something else" pointers. */
export const CHART_TYPE_CONTENT: Readonly<Record<ChartTypeV2, ChartTypeContent>>;

/** The three "Use it when" lines on a type page: the use case, the columns it needs, and series counts. */
export function useItWhen(type: ChartTypeV2): string[];
```

## Current state

- `apps/web/src/charts/ChartTypePage.tsx` does not exist yet.
- `apps/web/src/charts/chart-type-page.css` does not exist yet.
- `apps/web/src/charts/ChartTypePage.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/charts/ChartTypePage.tsx` with exactly this content:

```tsx
import {
  CHART_CATALOG,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
  type ChartTypeV2,
} from '@plotlume/contracts/chart-catalog';
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { toCanonicalJson } from '@plotlume/render';
import { ArrowRight, Check, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { PortableChart } from '../components/PortableChart';
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { ButtonLink, Container, CopyButton, ToggleField } from '../design/ui';
import { NotFoundPage } from '../pages/NotFoundPage';
import { publicRouteSeo } from '../seo/routes';
import { CHART_TYPE_CONTENT, useItWhen } from './content';
import './chart-type-page.css';

export function isChartType(value: string | undefined): value is ChartTypeV2 {
  return value !== undefined && (CHART_TYPES_V2 as readonly string[]).includes(value);
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  return typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
}

/** Public page for one chart type, at /charts/:type. Unknown types render the 404 page. */
export function ChartTypePage() {
  const { type } = useParams();
  if (!isChartType(type)) return <NotFoundPage />;
  return <ChartTypeContentView type={type} />;
}

function ChartTypeContentView({ type }: { type: ChartTypeV2 }) {
  const [dark, setDark] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const info = CHART_CATALOG[type];
  const content = CHART_TYPE_CONTENT[type];
  const spec = FIXTURES_V2[type].spec;
  const seo = publicRouteSeo(`/charts/${type}`);
  const columns = Object.keys(spec.data[0] ?? {}).slice(0, 3);
  const sample = spec.data.slice(0, 2);
  const label = info.label.toLowerCase();
  return (
    <PublicShell>
      <Seo
        title={seo.title}
        description={seo.description}
        path={seo.path}
        structuredData={seo.structuredData}
      />
      <main id="main" className="ct-page">
        <Container>
          <nav className="ct-crumbs pl-mono-s" aria-label="Breadcrumb">
            <Link to="/gallery">Chart types</Link> / <span>{CHART_FAMILY_LABELS[info.family]}</span>{' '}
            / <span aria-current="page">{info.label}</span>
          </nav>
          <div className="ct-head">
            <div>
              <h1 className="pl-display-l">{info.label} chart</h1>
              <p className="pl-body-l pl-muted">{content.lead}</p>
            </div>
            <div className="ct-actions">
              <ButtonLink
                to={`/app/studio?type=${type}`}
                icon={<ArrowRight size={16} aria-hidden="true" />}
              >
                {`Make a ${label} chart`}
              </ButtonLink>
              <CopyButton text={toCanonicalJson(spec)} label="Copy spec" />
            </div>
          </div>
          <div className="ct-body">
            <figure className="ct-chart pl-card" data-theme={dark ? 'dark' : 'light'}>
              <PortableChart
                spec={spec}
                theme={dark ? 'dark' : 'light'}
                width={720}
                height={440}
                idPrefix={`type-${type}`}
              />
              {showTable ? (
                <div className="ct-table-wrap">
                  <table className="ct-table">
                    <caption className="sr-only">{`${spec.title}: data`}</caption>
                    <thead>
                      <tr>
                        {Object.keys(spec.data[0] ?? {}).map((key) => (
                          <th key={key} scope="col">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {spec.data.slice(0, 12).map((row, i) => (
                        <tr key={i}>
                          {Object.keys(spec.data[0] ?? {}).map((key) => (
                            <td key={key}>{formatCell(row[key])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              <figcaption className="ct-chart-foot">
                <ToggleField label="Data table" checked={showTable} onChange={setShowTable} />
                <ToggleField label="Dark mode" checked={dark} onChange={setDark} />
                <span className="pl-mono-s pl-faint">Rendered by @plotlume/render</span>
              </figcaption>
            </figure>
            <aside className="ct-guide">
              <h2 className="pl-h4">Use it when</h2>
              <ul className="ct-list">
                {useItWhen(type).map((line) => (
                  <li key={line}>
                    <Check size={14} aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
              <h2 className="pl-h4">Pick something else when</h2>
              <ul className="ct-list is-avoid">
                {content.avoid.map((item) => (
                  <li key={item.type}>
                    <X size={14} aria-hidden="true" />
                    <Link to={`/charts/${item.type}`}>{item.text}</Link>
                  </li>
                ))}
              </ul>
              <h2 className="pl-h4">Data shape</h2>
              <table className="ct-shape">
                <thead>
                  <tr>
                    {columns.map((key) => (
                      <th key={key} scope="col">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sample.map((row, i) => (
                    <tr key={i}>
                      {columns.map((key) => (
                        <td key={key}>{formatCell(row[key])}</td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    {columns.map((key) => (
                      <td key={key}>…</td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <p className="pl-body-s pl-muted">
                Column names are yours. Plotlume maps them to the chart when it reads your data.
              </p>
            </aside>
          </div>
        </Container>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
```

2. Create `apps/web/src/charts/chart-type-page.css` with exactly this content:

```css
.ct-page {
  padding: 48px 0 96px;
}
.ct-crumbs {
  color: var(--pl-text-3);
}
.ct-crumbs a {
  color: inherit;
}
.ct-crumbs [aria-current] {
  color: var(--pl-text);
}
.ct-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  margin: 20px 0 40px;
}
.ct-head h1 {
  margin: 0 0 16px;
}
.ct-head p {
  max-width: 680px;
  margin: 0;
}
.ct-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.ct-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 48px;
  align-items: start;
}
.ct-chart {
  margin: 0;
  padding: 24px;
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow);
}
.ct-chart .portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}
.ct-chart-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--pl-border);
}
.ct-chart-foot .pl-mono-s {
  margin-left: auto;
}
.ct-table-wrap {
  max-height: 280px;
  margin-top: 16px;
  overflow: auto;
}
.ct-table,
.ct-shape {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--pl-mono);
  font-size: 12px;
}
.ct-table th,
.ct-table td,
.ct-shape th,
.ct-shape td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--pl-border);
  text-align: left;
}
.ct-table th,
.ct-shape th {
  color: var(--pl-text-3);
  font-weight: 400;
}
.ct-guide h2 {
  margin: 0 0 12px;
}
.ct-list {
  display: grid;
  gap: 10px;
  margin: 0 0 32px;
  padding: 0;
  list-style: none;
  font-size: 14px;
}
.ct-list li {
  display: flex;
  gap: 10px;
}
.ct-list svg {
  flex: none;
  margin-top: 3px;
  color: var(--pl-brand);
}
.ct-list.is-avoid svg {
  color: var(--pl-text-3);
}
.ct-list a {
  color: var(--pl-text);
}
.ct-shape {
  overflow: hidden;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
}
.ct-guide > p {
  margin: 12px 0 0;
}

@media (max-width: 960px) {
  .ct-head {
    flex-direction: column;
    align-items: flex-start;
  }
  .ct-body {
    grid-template-columns: 1fr;
  }
}
```

3. Create `apps/web/src/charts/ChartTypePage.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ChartTypePage, isChartType } from './ChartTypePage';

function renderType(path: string) {
  return renderPage(
    <Routes>
      <Route path="/charts/:type" element={<ChartTypePage />} />
    </Routes>,
    path,
  );
}

describe('ChartTypePage', () => {
  it('renders the slope chart page with guidance and a live chart', () => {
    const { container } = renderType('/charts/slope');
    expect(screen.getByRole('heading', { level: 1, name: 'Slope chart' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toContain(
      'Change over time',
    );
    expect(screen.getByRole('link', { name: /Make a slope chart/ }).getAttribute('href')).toBe(
      '/app/studio?type=slope',
    );
    expect(screen.getByRole('button', { name: 'Copy spec' })).toBeTruthy();
    expect(container.querySelector('.ct-chart svg')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Try a bump chart/ }).getAttribute('href')).toBe(
      '/charts/bump',
    );
    expect(container.querySelectorAll('.ct-shape tbody tr')).toHaveLength(3);
    expect(document.title).toBe('Slope chart — Plotlume');
  });

  it('toggles the data table and dark mode', () => {
    const { container } = renderType('/charts/bar');
    expect(container.querySelector('.ct-table')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Data table' }));
    expect(container.querySelector('.ct-table')).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: 'Dark mode' }));
    expect(container.querySelector('.ct-chart')!.getAttribute('data-theme')).toBe('dark');
  });

  it('shows the not found page for an unknown type', () => {
    renderType('/charts/spiral');
    expect(screen.queryByRole('heading', { name: /chart$/ })).toBeNull();
    expect(isChartType('spiral')).toBe(false);
    expect(isChartType('kpi')).toBe(true);
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/charts/ChartTypePage.tsx apps/web/src/charts/chart-type-page.css apps/web/src/charts/ChartTypePage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "renders the slope chart page with guidance and a live chart" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders the slope chart page with guidance and a live chart")
- WHEN the behaviour in "toggles the data table and dark mode" is exercised THE SYSTEM SHALL do what that test asserts. (test: "toggles the data table and dark mode")
- WHEN the behaviour in "shows the not found page for an unknown type" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the not found page for an unknown type")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T069`.
The last line must be `GATE PASS T069`. On `GATE FAIL T069 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not edit `App.tsx`; seam S006 adds the route.

## Done when

- `verify.ps1 -Card T069` prints `GATE PASS T069`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T069: Build the chart type page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
