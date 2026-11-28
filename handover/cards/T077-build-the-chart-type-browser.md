# T077: Build the chart type browser

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T077 (build), phase 11 |
| Depends on | T076 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/TypeBrowser.tsx`, `apps/web/src/studio/type-browser.css`, `apps/web/src/studio/TypeBrowser.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T077`):

1. `pnpm --filter @plotlume/web test src/studio/TypeBrowser.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/TypeBrowser.tsx apps/web/src/studio/type-browser.css apps/web/src/studio/TypeBrowser.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The chart type dialog searches the 46 types, filters by family, recommends three types for the data, disables types the data cannot draw with what they need, and returns the chosen type.

## Context

Module web-studio. Uses `CHANNEL_NEEDS` and `joinWords` from the chart type content (T067) and `fitAllTypes` and `recommendedTypes` (T070).

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;

export const CHART_FAMILIES = …;

export const CHART_FAMILY_LABELS: Readonly<Record<ChartFamily, string>>;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];

export type ChartFamily = (typeof CHART_FAMILIES)[number];

export type ChartTypeV2 = keyof typeof CHART_CATALOG;
```

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

```ts
// apps/web/src/charts/content.ts
/** What a column must hold for each encoding channel, in words shown on type pages and in the studio. */
export const CHANNEL_NEEDS: Readonly<Record<EncodingChannel, string>>;

export function joinWords(words: readonly string[]): string;
```

```ts
// apps/web/src/design/thumbs.tsx
/** Renders at the fixed 240×150 thumbnail size; `.pl-thumb svg` scales it to the cell width. */
export function ChartThumb({ type }: { type: ChartTypeV2 });
```

```ts
// apps/web/src/design/ui.tsx
export function Button({
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps);

/** Modal dialog with a title row, scrolling body and optional footer. Escape and the close button call onClose. */
export function Dialog({
  title,
  subtitle,
  onClose,
  footer,
  width = 760,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  width?: number;
  children: ReactNode;
});

/** Underlined tabs (Figma "Tab"). The panel is rendered by the caller. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
});
```

```ts
// apps/web/src/studio/fit.ts
/** Every chart type with whether the spec's data can draw it. Recommended types come first, in rank order. */
export function fitAllTypes(spec: ChartSpecV2): TypeFit[];

/** Classifies each column from its non-empty values: all numbers, all ISO dates, all US state codes, or text. */
export function profileColumns(rows: readonly ScalarRow[]): ColumnProfile[];

/** Up to `limit` recommended types for the data, best first, always including the current type. */
export function recommendedTypes(spec: ChartSpecV2, limit = 3): ChartTypeV2[];
```

## Current state

- `apps/web/src/studio/TypeBrowser.tsx` does not exist yet.
- `apps/web/src/studio/type-browser.css` does not exist yet.
- `apps/web/src/studio/TypeBrowser.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/TypeBrowser.tsx` with exactly this content:

```tsx
import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
  type ChartFamily,
  type ChartTypeV2,
} from '@plotlume/contracts/chart-catalog';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { Check, Search, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CHANNEL_NEEDS, joinWords } from '../charts/content';
import { ChartThumb } from '../design/thumbs';
import { Button, Dialog, Tabs } from '../design/ui';
import { fitAllTypes, profileColumns, recommendedTypes } from './fit';
import './type-browser.css';

type BrowserTab = 'all' | ChartFamily;

const SHORT_LABELS: Readonly<Record<ChartFamily, string>> = {
  time: 'Time',
  compare: 'Compare',
  part: 'Part',
  distribution: 'Distribution',
  relationship: 'Relationship',
  flow: 'Flow',
  maps: 'Maps',
  numbers: 'Numbers',
};

/** "Needs: …" text for a type, built from its required channels. */
export function typeNeeds(type: ChartTypeV2): string {
  const needs = CHART_CATALOG[type].required.map((channel) => CHANNEL_NEEDS[channel]);
  return needs.length > 0 ? `Needs ${joinWords(needs)}` : 'Works with any columns';
}

export interface TypeBrowserProps {
  spec: ChartSpecV2;
  datasetName: string;
  onClose: () => void;
  onUse: (type: ChartTypeV2) => void;
}

/** Dialog with all 46 chart types, grouped by family, marking which ones the current data can draw. */
export function TypeBrowser({ spec, datasetName, onClose, onUse }: TypeBrowserProps) {
  const [tab, setTab] = useState<BrowserTab>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ChartTypeV2>(spec.type);
  const fits = useMemo(() => new Map(fitAllTypes(spec).map((fit) => [fit.type, fit.fits])), [spec]);
  const recommended = useMemo(() => recommendedTypes(spec, 3), [spec]);
  const needle = query.trim().toLowerCase();
  const matches = (type: ChartTypeV2) =>
    !needle ||
    `${CHART_CATALOG[type].label} ${CHART_CATALOG[type].useWhen}`.toLowerCase().includes(needle);
  const families = tab === 'all' ? CHART_FAMILIES : [tab];
  const familyTypes = (family: ChartFamily) =>
    CHART_TYPES_V2.filter((type) => CHART_CATALOG[type].family === family && matches(type));
  const fitCount = (types: readonly ChartTypeV2[]) => types.filter((type) => fits.get(type)).length;
  const tile = (type: ChartTypeV2) => {
    const fit = fits.get(type) ?? false;
    return (
      <li key={type}>
        <button
          type="button"
          className="st-types-tile"
          aria-pressed={selected === type}
          disabled={!fit}
          title={fit ? CHART_CATALOG[type].useWhen : typeNeeds(type)}
          onClick={() => setSelected(type)}
        >
          <ChartThumb type={type} />
          <span>{CHART_CATALOG[type].label}</span>
          {!fit ? <span className="pl-body-s pl-faint">{typeNeeds(type)}</span> : null}
        </button>
      </li>
    );
  };
  return (
    <Dialog
      title="Chart types"
      subtitle={
        <span className="pl-mono-s">
          {datasetName} ·{' '}
          {profileColumns(spec.data)
            .map((column) => `${column.name} ${column.kind}`)
            .join(' · ')}
        </span>
      }
      onClose={onClose}
      width={920}
      footer={
        <>
          <span className="pl-body-s pl-muted">
            Switching keeps your data, notes and findings. No credits.
          </span>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onUse(selected)} disabled={!fits.get(selected)}>
            {`Use ${CHART_CATALOG[selected].label}`}
          </Button>
        </>
      }
    >
      <label className="st-types-search">
        <Search size={15} aria-hidden="true" />
        <input
          aria-label="Search chart types"
          placeholder={`Search ${CHART_TYPES_V2.length} types, e.g. “ranking” or “map”`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <Tabs
        label="Chart families"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'all', label: `All ${CHART_TYPES_V2.length}` },
          ...CHART_FAMILIES.map((family) => ({ value: family, label: SHORT_LABELS[family] })),
        ]}
      />
      {tab === 'all' && !needle ? (
        <section className="st-types-section" aria-label="Recommended for this data">
          <h3 className="pl-label-m">Recommended for this data</h3>
          <ol className="st-types-recommended">
            {recommended.map((type, i) => (
              <li key={type}>
                <button
                  type="button"
                  className="st-types-card"
                  aria-pressed={selected === type}
                  onClick={() => setSelected(type)}
                >
                  <ChartThumb type={type} />
                  <span className="pl-label-m">
                    {i + 1} {CHART_CATALOG[type].label}
                    {selected === type ? <Check size={14} aria-hidden="true" /> : null}
                  </span>
                  <span className="pl-body-s pl-muted">{CHART_CATALOG[type].useWhen}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {families.map((family) => {
        const types = familyTypes(family);
        if (types.length === 0) return null;
        const count = fitCount(types);
        return (
          <section
            key={family}
            className="st-types-section"
            aria-label={CHART_FAMILY_LABELS[family]}
          >
            <h3 className="pl-label-m">
              {CHART_FAMILY_LABELS[family]}{' '}
              <span
                className={count > 0 ? 'st-types-count' : 'pl-faint'}
              >{`${count} of ${types.length} fit`}</span>
            </h3>
            {count === 0 && tab !== 'all' ? (
              <div className="st-types-empty" role="note">
                <TriangleAlert size={15} aria-hidden="true" />
                <div>
                  <p className="pl-label-m">{`${CHART_FAMILY_LABELS[family]} charts need different columns`}</p>
                  <p className="pl-body-s pl-muted">
                    {`Upload a new version of ${datasetName} with the columns below. Your notes and theme carry over.`}
                  </p>
                </div>
              </div>
            ) : null}
            <ul className="st-types-grid">{types.map(tile)}</ul>
          </section>
        );
      })}
    </Dialog>
  );
}
```

2. Create `apps/web/src/studio/type-browser.css` with exactly this content:

```css
.st-types-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  margin-bottom: 12px;
  padding: 0 12px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-md);
  color: var(--pl-text-3);
}
.st-types-search input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--pl-text);
  font: inherit;
  font-size: 14px;
}
.st-types-section {
  margin-top: 20px;
}
.st-types-section h3 {
  margin: 0 0 12px;
}
.st-types-count {
  color: var(--pl-positive);
  font-family: var(--pl-mono);
  font-size: 11px;
}
.st-types-section h3 .pl-faint {
  font-family: var(--pl-mono);
  font-size: 11px;
}
.st-types-recommended {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.st-types-card {
  display: grid;
  gap: 8px;
  width: 100%;
  padding: 12px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  color: var(--pl-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.st-types-card .pl-label-m {
  display: flex;
  align-items: center;
  gap: 6px;
}
.st-types-card[aria-pressed='true'],
.st-types-tile[aria-pressed='true'] {
  border-color: var(--pl-brand);
  background: var(--pl-brand-soft);
}
.st-types-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.st-types-tile {
  display: grid;
  gap: 6px;
  width: 100%;
  padding: 6px;
  border: 1px solid transparent;
  border-radius: var(--pl-radius-md);
  background: transparent;
  color: var(--pl-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.st-types-tile:disabled {
  cursor: not-allowed;
}
.st-types-tile:disabled .pl-thumb {
  opacity: 0.45;
}
.st-types-empty {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
  padding: 16px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-warning-soft);
}
.st-types-empty svg {
  flex: none;
  color: var(--pl-warning);
}
.st-types-empty p {
  margin: 0 0 4px;
}

@media (max-width: 760px) {
  .st-types-recommended {
    grid-template-columns: 1fr;
  }
}
```

3. Create `apps/web/src/studio/TypeBrowser.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { TypeBrowser, typeNeeds } from './TypeBrowser';

function renderBrowser() {
  const onUse = vi.fn();
  const onClose = vi.fn();
  renderPage(
    <TypeBrowser spec={SIGNUPS_SPEC} datasetName="signups.csv" onClose={onClose} onUse={onUse} />,
  );
  return { onUse, onClose };
}

describe('TypeBrowser', () => {
  it('recommends three types and picks one', () => {
    const { onUse } = renderBrowser();
    const recommended = screen.getByRole('region', { name: 'Recommended for this data' });
    expect(within(recommended).getAllByRole('button')).toHaveLength(3);
    fireEvent.click(within(recommended).getByRole('button', { name: /Line/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Use Line' }));
    expect(onUse).toHaveBeenCalledWith('line');
  });

  it('disables types the data cannot draw and explains what maps need', () => {
    renderBrowser();
    fireEvent.click(screen.getByRole('tab', { name: 'Maps' }));
    expect(screen.getByRole('note').textContent).toContain('Maps charts need different columns');
    const tile = screen.getByRole('button', { name: /Tile grid map/ }) as HTMLButtonElement;
    expect(tile.disabled).toBe(true);
    expect(typeNeeds('tile-grid-map')).toBe(
      'Needs region names or codes and a numeric value column',
    );
  });

  it('filters by search and closes', () => {
    const { onClose } = renderBrowser();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search chart types' }), {
      target: { value: 'funnel' },
    });
    expect(screen.queryByRole('region', { name: 'Recommended for this data' })).toBeNull();
    expect(screen.getByRole('button', { name: /Funnel/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Line/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/TypeBrowser.tsx apps/web/src/studio/type-browser.css apps/web/src/studio/TypeBrowser.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "recommends three types and picks one" is exercised THE SYSTEM SHALL do what that test asserts. (test: "recommends three types and picks one")
- WHEN the behaviour in "disables types the data cannot draw and explains what maps need" is exercised THE SYSTEM SHALL do what that test asserts. (test: "disables types the data cannot draw and explains what maps need")
- WHEN the behaviour in "filters by search and closes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "filters by search and closes")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T077`.
The last line must be `GATE PASS T077`. On `GATE FAIL T077 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T077` prints `GATE PASS T077`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T077: Build the chart type browser
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
