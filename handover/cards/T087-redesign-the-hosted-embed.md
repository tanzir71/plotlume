# T087: Redesign the hosted embed

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T087 (build), phase 13 |
| Depends on | T086 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R20 |

**Create:** `apps/web/src/embed/embed-page.css`

**Modify:** `apps/web/src/embed/EmbedPage.tsx`, `apps/web/src/embed/EmbedPage.test.tsx`

**Read only:** `apps/web/src/components/PortableChart.tsx`, `apps/web/src/theme/themeTokens.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T087`):

1. `pnpm --filter @plotlume/web test src/embed/EmbedPage.test.tsx` -> exit 0, output contains ` passed`, output does not contain ` failed`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/embed/EmbedPage.tsx apps/web/src/embed/embed-page.css apps/web/src/embed/EmbedPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/e/:id` shows the chart card from the Figma: title and summary, theme and link buttons, the chart drawn from the upgraded v2 spec, and a footer with the verified findings, a Data table, SVG download and the Plotlume credit. Loading shows a skeleton.

## Context

Module web-embed. Data loading, theme override and the returned theme tokens stay as they are. The v1 spec from the API is drawn through `upgradeSpecV1` and `PortableChart`; the returned theme becomes the v2 spec theme.

## Contracts (do not modify)

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

```ts
// packages/contracts/src/render-api.ts
/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

/** Signature of `upgradeSpecV1` in `@plotlume/render`. */
export type UpgradeSpecV1 = (spec: ChartSpecV1) => ChartSpecV2;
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
// apps/web/src/data/fixtures.ts
export const revenueInsight = …;

export const revenueSpec: ChartSpecV1;
```

```ts
// apps/web/src/theme/ThemeProvider.tsx
export function useTheme(): ThemeContextValue;

export type ThemePreference = 'light' | 'dark' | 'system';
```

```ts
// apps/web/src/theme/themeTokens.ts
export function themeTokenStyle(theme: ThemeTokens | null | undefined): ThemeStyle | undefined;
```

## Current state

- `apps/web/src/embed/embed-page.css` does not exist yet.
- `apps/web/src/embed/EmbedPage.tsx` exists; the steps below change it exactly as shown.
- `apps/web/src/embed/EmbedPage.test.tsx` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Replace the whole content of `apps/web/src/embed/EmbedPage.tsx` with exactly this content:

```tsx
import {
  chartSpecV1Schema,
  generatedCardSchema,
  themeTokensSchema,
  type ChartSpecV1,
  type ThemeTokens,
} from '@plotlume/contracts';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { renderChart, upgradeSpecV1 } from '@plotlume/render';
import { Check, ChevronDown, Download, Link2, Lock, Moon, Sun, Table2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { PortableChart } from '../components/PortableChart';
import { Seo } from '../components/Seo';
import type { RuntimeConfig } from '../config/runtime';
import { revenueInsight, revenueSpec } from '../data/fixtures';
import { useTheme, type ThemePreference } from '../theme/ThemeProvider';
import { themeTokenStyle } from '../theme/themeTokens';
import './embed-page.css';

interface EmbedContent {
  spec: ChartSpecV1;
  card: { title: string; summary: string; findings: string[] };
  returnedTheme: ThemeTokens | null;
}

function queryTheme(value: string | null): ThemePreference | null {
  return value === 'light' || value === 'dark' || value === 'system' ? value : null;
}

function parseEmbedPayload(value: unknown): EmbedContent {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('Invalid embed response');
  const payload = value as Record<string, unknown>;
  const chart = chartSpecV1Schema.safeParse(payload['chart']);
  const card = generatedCardSchema.safeParse(payload['card']);
  const theme = payload['theme'] === null ? null : themeTokensSchema.safeParse(payload['theme']);
  if (!chart.success || !card.success || (theme !== null && !theme.success))
    throw new Error('Invalid embed response');
  return {
    spec: chart.data,
    card: card.data,
    returnedTheme: theme === null ? null : theme.data,
  };
}

export function EmbedPage({ config }: { config: RuntimeConfig }) {
  const { opaqueId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { theme: productTheme } = useTheme();
  const [themeOverride, setThemeOverride] = useState<ThemePreference | null>(() =>
    queryTheme(searchParams.get('theme')),
  );
  const [content, setContent] = useState<EmbedContent | null>(() =>
    config.previewMode === 'fixture'
      ? {
          spec: revenueSpec,
          card: {
            title: revenueSpec.title,
            summary: revenueInsight.summary,
            findings: revenueInsight.findings.map((finding) => finding.body),
          },
          returnedTheme: null,
        }
      : null,
  );
  const [status, setStatus] = useState<'loading' | 'ready' | 'not-found' | 'error'>(() =>
    config.previewMode === 'fixture' ? 'ready' : 'loading',
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (config.previewMode !== 'live' || !config.apiBaseUrl) return;
    const controller = new AbortController();
    setStatus('loading');
    fetch(`${config.apiBaseUrl}/v1/public/charts/${encodeURIComponent(opaqueId)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 404) {
          setStatus('not-found');
          return;
        }
        if (!response.ok) throw new Error('Embed unavailable');
        setContent(parseEmbedPayload(await response.json()));
        setStatus('ready');
      })
      .catch((error) => {
        if ((error as Error).name !== 'AbortError') setStatus('error');
      });
    return () => controller.abort();
  }, [config.apiBaseUrl, config.previewMode, opaqueId]);

  const effectiveTheme: ThemePreference =
    themeOverride ?? content?.returnedTheme?.mode ?? productTheme;
  const nextTheme: ThemePreference =
    effectiveTheme === 'light' ? 'dark' : effectiveTheme === 'dark' ? 'system' : 'light';
  const chartTheme = resolveMode(effectiveTheme);
  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };

  return (
    <main className="embed-page em-page" data-testid="embed-root" data-theme={effectiveTheme}>
      <Seo
        title={content?.card.title ?? 'Plotlume chart'}
        description={content?.spec.description ?? 'Hosted Plotlume chart'}
        path={`/e/${opaqueId}`}
        noindex
      />
      {status === 'loading' ? (
        <div className="em-card em-skeleton" role="status">
          <span className="sr-only">Loading chart…</span>
          <span className="em-skeleton-line" aria-hidden="true" />
          <span className="em-skeleton-line is-short" aria-hidden="true" />
          <span className="em-skeleton-plot" aria-hidden="true" />
        </div>
      ) : null}
      {status === 'not-found' ? (
        <div className="em-card em-state">
          <Lock size={18} aria-hidden="true" />
          <h1 className="pl-h4">Chart not found</h1>
          <p className="pl-body-s pl-muted">
            It may have been removed by its owner. Removed charts take their data with them.
          </p>
          <a className="em-credit pl-mono-s" href="https://plotlume.com">
            Plotlume
          </a>
        </div>
      ) : null}
      {status === 'error' ? (
        <div className="em-card em-state">
          <h1 className="pl-h4">Chart unavailable</h1>
          <p className="pl-body-s pl-muted">Try again in a moment.</p>
        </div>
      ) : null}
      {status === 'ready' && content ? (
        <EmbedCard
          content={content}
          chartTheme={chartTheme}
          themeLabel={`Use ${nextTheme} theme`}
          onTheme={() => setThemeOverride(nextTheme)}
          copied={copied}
          onCopy={() => void copyLink()}
        />
      ) : null}
    </main>
  );
}

function resolveMode(theme: ThemePreference): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function EmbedCard({
  content,
  chartTheme,
  themeLabel,
  onTheme,
  copied,
  onCopy,
}: {
  content: EmbedContent;
  chartTheme: 'light' | 'dark';
  themeLabel: string;
  onTheme: () => void;
  copied: boolean;
  onCopy: () => void;
}) {
  const [showData, setShowData] = useState(false);
  const spec: ChartSpecV2 = {
    ...upgradeSpecV1(content.spec),
    ...(content.returnedTheme ? { theme: content.returnedTheme } : {}),
  };
  const columns = Object.keys(spec.data[0] ?? {});
  const downloadSvg = () => {
    const svg = renderChart(spec, { width: 960, height: 540, theme: chartTheme }).svg;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chart.svg';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };
  return (
    <article
      className="em-card"
      data-theme={chartTheme}
      style={themeTokenStyle(content.returnedTheme)}
    >
      <header className="em-head">
        <div>
          <h1 className="pl-h4">{content.card.title}</h1>
          <p className="pl-body-s pl-muted">{content.card.summary}</p>
        </div>
        <div className="em-tools">
          <button type="button" className="pl-icon-btn" onClick={onTheme} aria-label={themeLabel}>
            {chartTheme === 'dark' ? (
              <Moon size={15} aria-hidden="true" />
            ) : (
              <Sun size={15} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="pl-icon-btn"
            onClick={onCopy}
            aria-label={copied ? 'Copied' : 'Copy link'}
          >
            {copied ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Link2 size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>
      <PortableChart
        spec={spec}
        theme={chartTheme}
        width={760}
        height={380}
        chrome="plot"
        idPrefix="embed"
      />
      {showData ? (
        <div className="em-data">
          <table>
            <caption className="sr-only">{`${content.card.title}: data`}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {spec.data.map((row, i) => (
                <tr key={i}>
                  {columns.map((column) => (
                    <td key={column}>{String(row[column] ?? '—')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <footer className="em-foot">
        <details className="em-findings">
          <summary>
            <Check size={14} aria-hidden="true" />
            {`${content.card.findings.length} verified finding${content.card.findings.length === 1 ? '' : 's'}`}
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <ol>
            {content.card.findings.map((finding) => (
              <li key={finding} className="pl-body-s">
                {finding}
              </li>
            ))}
          </ol>
        </details>
        <div className="em-foot-tools">
          <button
            type="button"
            aria-pressed={showData}
            onClick={() => setShowData((value) => !value)}
          >
            <Table2 size={14} aria-hidden="true" /> Data
          </button>
          <button type="button" onClick={downloadSvg}>
            <Download size={14} aria-hidden="true" /> SVG
          </button>
          <a
            className="em-credit pl-mono-s"
            href="https://plotlume.com"
            target="_blank"
            rel="noreferrer"
          >
            Plotlume
          </a>
        </div>
      </footer>
    </article>
  );
}
```

2. Create `apps/web/src/embed/embed-page.css` with exactly this content:

```css
.em-page {
  min-height: 100vh;
  padding: 16px;
  background: transparent;
}
.em-card {
  max-width: 820px;
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  color: var(--pl-text);
}
.em-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 8px;
}
.em-head h1,
.em-head p {
  margin: 0 0 4px;
}
.em-tools {
  display: flex;
  gap: 4px;
}
.em-card .portable-chart {
  padding: 0 16px;
}
.em-card .portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}
.em-data {
  max-height: 240px;
  margin: 0 24px;
  overflow: auto;
  border-top: 1px solid var(--pl-border);
}
.em-data table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--pl-mono);
  font-size: 12px;
}
.em-data th,
.em-data td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--pl-border);
  text-align: left;
}
.em-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
  padding: 12px 24px;
  border-top: 1px solid var(--pl-border);
}
.em-findings summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  list-style: none;
  cursor: pointer;
}
.em-findings summary svg:first-child {
  color: var(--pl-positive);
}
.em-findings ol {
  margin: 10px 0 0;
  padding-left: 20px;
}
.em-foot-tools {
  display: flex;
  align-items: center;
  gap: 14px;
}
.em-foot-tools button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: none;
  color: var(--pl-text-2);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.em-foot-tools button[aria-pressed='true'] {
  color: var(--pl-text);
}
.em-credit {
  color: var(--pl-text-3);
  text-decoration: none;
}
.em-state {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 48px 24px;
  text-align: center;
}
.em-state h1,
.em-state p {
  margin: 0;
}
.em-skeleton {
  display: grid;
  gap: 10px;
  padding: 20px 24px;
}
.em-skeleton-line {
  width: 60%;
  height: 14px;
  border-radius: 4px;
  background: var(--pl-sunken);
}
.em-skeleton-line.is-short {
  width: 35%;
}
.em-skeleton-plot {
  height: 260px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-sunken);
}
```

3. In `apps/web/src/embed/EmbedPage.test.tsx`, replace this block (it occurs exactly once):

```tsx
import { render, screen } from '@testing-library/react';
```

   with this block:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
```

4. In `apps/web/src/embed/EmbedPage.test.tsx`, replace this block (it occurs exactly once):

```tsx
    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy();
  });
});
```

   with this block:

```tsx
    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy();
  });

  it('folds findings into the footer and shows the data table on demand', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 })),
    );
    const { container } = renderEmbed();
    await screen.findByRole('heading', { name: 'Public card title' });
    expect(screen.getByText('2 verified findings')).toBeTruthy();
    expect(container.querySelector('.em-card svg')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Data' }));
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy();
  });
});
```

5. Run `pnpm exec prettier --write apps/web/src/embed/EmbedPage.tsx apps/web/src/embed/embed-page.css apps/web/src/embed/EmbedPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "folds findings into the footer and shows the data table on demand" is exercised THE SYSTEM SHALL do what that test asserts. (test: "folds findings into the footer and shows the data table on demand")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T087`.
The last line must be `GATE PASS T087`. On `GATE FAIL T087 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not change the fetch URL, `parseEmbedPayload` or the theme override logic.

## Done when

- `verify.ps1 -Card T087` prints `GATE PASS T087`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T087: Redesign the hosted embed
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
