# T055: Build the chart types section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T055 (build), phase 9 |
| Depends on | T054 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/families.ts`, `apps/web/src/landing/ChartTypes.tsx`, `apps/web/src/landing/chart-types.css`, `apps/web/src/landing/ChartTypes.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T055`):

1. `pnpm --filter @plotlume/web test src/landing/ChartTypes.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/families.ts apps/web/src/landing/ChartTypes.tsx apps/web/src/landing/chart-types.css apps/web/src/landing/ChartTypes.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "46 chart types. Picked for your data." section shows the tile grid map recommendation with its reasons and three alternatives, then every chart type grouped in its eight families, each linking to `/charts/<type>`.

## Context

Module web-landing. `ChartThumb` (design foundation) draws each type's fixture without axes. The legend steps use the sequential ramp from `resolvePalette`.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export type ChartFamily = (typeof CHART_FAMILIES)[number];

export const CHART_CATALOG = …;

export const CHART_FAMILIES = …;

export const CHART_FAMILY_LABELS: Readonly<Record<ChartFamily, string>>;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];
```

```ts
// packages/contracts/src/palette.ts
/**
 * The palette a chart renders with. `mode` wins over `theme.mode`; theme tokens override the
 * background, text, grid, focus (accent) and categorical colors.
 */
export function resolvePalette(mode: ThemeMode | undefined, theme?: ThemeTokens): ChartPalette;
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
// apps/web/src/design/samples.ts
/** signups_by_state.csv: signups per 100,000 residents for the 50 states and DC. */
export const STATE_ROWS: readonly ScalarRow[];

export const STATE_SPEC: ChartSpecV2;
```

```ts
// apps/web/src/design/thumbs.tsx
/** Renders at the fixed 240×150 thumbnail size; `.pl-thumb svg` scales it to the cell width. */
export function ChartThumb({ type }: { type: ChartTypeV2 });
```

```ts
// apps/web/src/design/ui.tsx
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

/** Section heading: a two-line title (split on "\n") with an optional lead paragraph beside it. */
export function SectionHeading({
  title,
  lead,
  id,
}: {
  title: string;
  lead?: ReactNode;
  id?: string;
});
```

```ts
// apps/web/src/theme/ThemeProvider.tsx
export function useTheme(): ThemeContextValue;
```

## Current state

- `apps/web/src/landing/families.ts` does not exist yet.
- `apps/web/src/landing/ChartTypes.tsx` does not exist yet.
- `apps/web/src/landing/chart-types.css` does not exist yet.
- `apps/web/src/landing/ChartTypes.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/families.ts` with exactly this content:

```ts
import type { ChartFamily } from '@plotlume/contracts/chart-catalog';

/** One-line description per chart family, shown under family headings on public pages. */
export const FAMILY_BLURBS: Readonly<Record<ChartFamily, string>> = {
  time: 'Trends, launches and seasons',
  compare: 'Rank and compare categories',
  part: 'Shares that add up to 100%',
  distribution: 'Spread, skew and outliers',
  relationship: 'How two measures move together',
  flow: 'Funnels, budgets and timelines',
  maps: 'Anything with a place in it',
  numbers: 'Headline numbers and the detail',
};
```

2. Create `apps/web/src/landing/ChartTypes.tsx` with exactly this content:

```tsx
import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
} from '@plotlume/contracts/chart-catalog';
import { resolvePalette } from '@plotlume/contracts/palette';
import { ArrowRight, FileSpreadsheet, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PortableChart } from '../components/PortableChart';
import { STATE_ROWS, STATE_SPEC } from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { CheckItem, CheckList, Container, SectionHeading } from '../design/ui';
import { useTheme } from '../theme/ThemeProvider';
import { FAMILY_BLURBS } from './families';
import './chart-types.css';

const ALTERNATIVES = [
  {
    type: 'choropleth',
    label: 'Choropleth',
    why: 'True geography, when shape matters more than size',
  },
  { type: 'bar', label: 'Bar', why: 'Ranked list of all 51, best for exact comparisons' },
  {
    type: 'symbol-map',
    label: 'Symbol map',
    why: 'Total signups as circle size instead of a rate',
  },
] as const;

const INCLUDES = [
  'Annotations',
  'Reference lines',
  'Light and dark',
  'Screen-reader data table',
  'SVG, HTML, JSON and Mermaid export',
  'Your brand theme',
];

/** Five equal steps between the smallest and largest rate, matching the renderer's sequential scale. */
function legendSteps(): string[] {
  const values = STATE_ROWS.map((row) => row['rate'] as number);
  const min = Math.min(...values);
  const step = (Math.max(...values) - min) / 5;
  return [0, 1, 2, 3, 4].map((i) =>
    i === 0
      ? `Under ${Math.round(min + step)}`
      : i === 4
        ? `${Math.round(min + step * 4)}+`
        : `${Math.round(min + step * i)}–${Math.round(min + step * (i + 1))}`,
  );
}

/** "46 chart types. Picked for your data.": a recommendation demo and the full family grid. */
export function ChartTypes() {
  const { resolvedTheme } = useTheme();
  const palette = resolvePalette(resolvedTheme);
  return (
    <section className="lp-chart-types" id="product" aria-labelledby="chart-types-title">
      <Container>
        <SectionHeading
          id="chart-types-title"
          title={'46 chart types.\nPicked for your data.'}
          lead="Describe what you want to see. Plotlume reads your columns, recommends the chart that fits, and tells you why. Every type shares one spec, so switching costs nothing."
        />
        <div className="lp-recommend">
          <div className="lp-recommend-demo pl-card">
            <div className="lp-recommend-ask">
              <span>
                <MessageSquare size={14} aria-hidden="true" /> “Where do our signups come from?”
              </span>
              <span className="pl-mono-s pl-faint">
                <FileSpreadsheet size={13} aria-hidden="true" /> signups_by_state.csv · 51 rows
              </span>
            </div>
            <div className="lp-recommend-chart">
              <h3 className="pl-h3">{STATE_SPEC.title}</h3>
              <p className="pl-body-s pl-muted">{STATE_SPEC.description}</p>
              <PortableChart
                spec={STATE_SPEC}
                theme={resolvedTheme}
                width={720}
                height={440}
                chrome="plot"
                idPrefix="recommend"
              />
              <ul className="lp-recommend-legend" aria-label="Legend">
                {legendSteps().map((label, i) => (
                  <li key={label}>
                    <span style={{ background: palette.sequential[i] }} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="lp-recommend-why">
            <h3 className="pl-h4">Why a tile grid map</h3>
            <CheckList>
              <CheckItem>Your data has a column of US state codes.</CheckItem>
              <CheckItem>
                Every state gets the same space, so Rhode Island reads as clearly as Texas.
              </CheckItem>
              <CheckItem>
                One measure per state fits a five-step scale that stays readable for colour-blind
                readers.
              </CheckItem>
            </CheckList>
            <p className="pl-body-s pl-muted lp-recommend-also">
              Also fits this data · switch for free
            </p>
            <ul className="lp-recommend-alternatives">
              {ALTERNATIVES.map((alt) => (
                <li key={alt.type}>
                  <Link to={`/charts/${alt.type}`} className="pl-card">
                    <ChartThumb type={alt.type} />
                    <span>
                      <strong>{alt.label}</strong>
                      <span className="pl-body-s pl-muted">{alt.why}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lp-families-head">
          <h3 className="pl-h2">Every type, one spec</h3>
          <Link to="/gallery" className="lp-families-link">
            Open the gallery <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="lp-families">
          {CHART_FAMILIES.map((family) => {
            const types = CHART_TYPES_V2.filter((type) => CHART_CATALOG[type].family === family);
            return (
              <section key={family} className="lp-family" aria-label={CHART_FAMILY_LABELS[family]}>
                <header>
                  <h4 className="pl-label-m">
                    {CHART_FAMILY_LABELS[family]}{' '}
                    <span className="pl-mono-s pl-faint">{types.length}</span>
                  </h4>
                  <span className="pl-body-s pl-faint">{FAMILY_BLURBS[family]}</span>
                </header>
                <ul>
                  {types.map((type) => (
                    <li key={type}>
                      <Link to={`/charts/${type}`}>
                        <ChartThumb type={type} />
                        <span>{CHART_CATALOG[type].label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <div className="lp-includes pl-card">
          <span className="pl-eyebrow">Every type includes</span>
          <CheckList>
            {INCLUDES.map((item) => (
              <CheckItem key={item}>{item}</CheckItem>
            ))}
          </CheckList>
        </div>
      </Container>
    </section>
  );
}
```

3. Create `apps/web/src/landing/chart-types.css` with exactly this content:

```css
.lp-chart-types {
  padding: 96px 0;
  border-top: 1px solid var(--pl-border);
}
.lp-recommend {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: 40px;
  align-items: start;
}
.lp-recommend-demo {
  overflow: hidden;
  box-shadow: var(--pl-shadow);
}
.lp-recommend-ask {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--pl-border);
  font-size: 13px;
}
.lp-recommend-ask span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.lp-recommend-chart {
  padding: 24px;
}
.lp-recommend-chart .pl-body-s {
  margin: 4px 0 16px;
}
.lp-recommend-chart .portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}
.lp-recommend-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
  color: var(--pl-text-2);
  font-family: var(--pl-mono);
  font-size: 11px;
}
.lp-recommend-legend li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.lp-recommend-legend span {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}
.lp-recommend-why .pl-h4 {
  margin-bottom: 16px;
}
.lp-recommend-also {
  margin: 24px 0 12px;
  padding-top: 20px;
  border-top: 1px solid var(--pl-border);
}
.lp-recommend-alternatives {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.lp-recommend-alternatives a {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 14px;
  align-items: center;
  padding: 10px;
  color: var(--pl-text);
  text-decoration: none;
}
.lp-recommend-alternatives a:hover {
  border-color: var(--pl-border-strong);
}
.lp-recommend-alternatives strong {
  display: block;
  font-size: 14px;
  font-weight: 500;
}
.lp-families-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 96px 0 24px;
}
.lp-families-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--pl-brand);
  font-size: 14px;
  text-decoration: none;
}
.lp-families {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px 48px;
}
.lp-family header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--pl-border);
}
.lp-family h4 {
  margin: 0;
}
.lp-family ul {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px 12px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
.lp-family a {
  display: grid;
  gap: 8px;
  color: var(--pl-text-2);
  font-size: 12px;
  text-decoration: none;
}
.lp-family a:hover {
  color: var(--pl-text);
}
.lp-family a:hover .pl-thumb {
  border-color: var(--pl-border-strong);
}
.lp-includes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 24px;
  margin-top: 56px;
  padding: 16px 20px;
}
.lp-includes .pl-checklist {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
}

@media (max-width: 960px) {
  .lp-chart-types {
    padding: 56px 0;
  }
  .lp-recommend,
  .lp-families {
    grid-template-columns: 1fr;
  }
  .lp-family ul {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
```

4. Create `apps/web/src/landing/ChartTypes.test.tsx` with exactly this content:

```tsx
import { CHART_TYPES_V2 } from '@plotlume/contracts/chart-catalog';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ChartTypes } from './ChartTypes';

describe('ChartTypes', () => {
  it('links every chart type to its page, grouped in eight families', () => {
    const { container } = renderPage(<ChartTypes />);
    expect(container.querySelectorAll('.lp-family')).toHaveLength(8);
    for (const type of CHART_TYPES_V2) {
      expect(container.querySelector(`.lp-family a[href="/charts/${type}"]`)).toBeTruthy();
    }
    expect(container.querySelectorAll('.lp-family .pl-thumb')).toHaveLength(CHART_TYPES_V2.length);
  });

  it('recommends a tile grid map with three alternatives', () => {
    const { container } = renderPage(<ChartTypes />);
    expect(screen.getByRole('heading', { name: 'Why a tile grid map' })).toBeTruthy();
    const alternatives = [...container.querySelectorAll('.lp-recommend-alternatives a')].map((a) =>
      a.getAttribute('href'),
    );
    expect(alternatives).toEqual(['/charts/choropleth', '/charts/bar', '/charts/symbol-map']);
    expect(container.querySelectorAll('.lp-recommend-legend li')).toHaveLength(5);
  });
});
```

5. Run `pnpm exec prettier --write apps/web/src/landing/families.ts apps/web/src/landing/ChartTypes.tsx apps/web/src/landing/chart-types.css apps/web/src/landing/ChartTypes.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "links every chart type to its page, grouped in eight families" is exercised THE SYSTEM SHALL do what that test asserts. (test: "links every chart type to its page, grouped in eight families")
- WHEN the behaviour in "recommends a tile grid map with three alternatives" is exercised THE SYSTEM SHALL do what that test asserts. (test: "recommends a tile grid map with three alternatives")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T055`.
The last line must be `GATE PASS T055`. On `GATE FAIL T055 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T055` prints `GATE PASS T055`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T055: Build the chart types section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
