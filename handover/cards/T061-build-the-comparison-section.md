# T061: Build the comparison section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T061 (build), phase 9 |
| Depends on | T060 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/Comparison.tsx`, `apps/web/src/landing/comparison.css`, `apps/web/src/landing/Comparison.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T061`):

1. `pnpm --filter @plotlume/web test src/landing/Comparison.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/Comparison.tsx apps/web/src/landing/comparison.css apps/web/src/landing/Comparison.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "Where Plotlume fits." section compares Plotlume, Datawrapper, Flourish and Tako across eight rows, highlights the Plotlume column and dates the sources.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file. `GITHUB_URL` comes from `PublicShell` (T053).

## Contracts (do not modify)

```ts
// apps/web/src/components/PublicShell.tsx
export const GITHUB_URL = 'https://github.com/plotlume/plotlume';
```

```ts
// apps/web/src/design/ui.tsx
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

## Current state

- `apps/web/src/landing/Comparison.tsx` does not exist yet.
- `apps/web/src/landing/comparison.css` does not exist yet.
- `apps/web/src/landing/Comparison.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/Comparison.tsx` with exactly this content:

```tsx
import { Check } from 'lucide-react';

import { GITHUB_URL } from '../components/PublicShell';
import { Container, SectionHeading } from '../design/ui';
import './comparison.css';

export const COMPARISON_TOOLS = ['Plotlume', 'Datawrapper', 'Flourish', 'Tako'] as const;

interface ComparisonRow {
  readonly label: string;
  /** Plotlume's cell; `strong` adds a check mark. */
  readonly ours: { readonly text: string; readonly strong: boolean };
  readonly others: readonly [string, string, string];
}

export const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    label: 'Prompt + your data → chart',
    ours: { text: 'Validated, declarative spec', strong: true },
    others: ['Manual editor', 'Assistant and MCP connector', 'Thin-Viz API'],
  },
  {
    label: 'Works in a GitHub README',
    ours: { text: 'SVG with light and dark', strong: true },
    others: ['PNG; SVG on Pro', 'Image export on paid plans', 'Image URL'],
  },
  {
    label: 'Charts work without the vendor',
    ours: { text: 'Open renderer and files', strong: true },
    others: ['Self-hosting on Enterprise', 'HTML export on Publisher', 'Hosted only'],
  },
  {
    label: 'Findings checked against your rows',
    ours: { text: 'Every number, every time', strong: true },
    others: ['—', '—', 'Answers from licensed data'],
  },
  {
    label: 'Raw rows stored',
    ours: { text: 'Never', strong: false },
    others: ['Stored with the chart', 'Stored with the chart', 'Own-data cards are public'],
  },
  {
    label: 'Chart types',
    ours: { text: '46, recommended for your columns', strong: true },
    others: ['Charts, maps and tables', '50+ templates', 'About 15 card components'],
  },
  {
    label: 'Scrollytelling',
    ours: { text: 'Not yet', strong: false },
    others: ['—', 'Publisher plan', '—'],
  },
  {
    label: 'Paid entry',
    ours: { text: '$9 credit pack', strong: false },
    others: ['$21 per user/mo', 'Quote or Canva Business', 'From $7 per 1k searches'],
  },
];

/** "Where Plotlume fits.": an honest comparison with the hosted tools. */
export function Comparison() {
  return (
    <section className="lp-comparison" id="compare" aria-labelledby="comparison-title">
      <Container>
        <SectionHeading
          id="comparison-title"
          title="Where Plotlume fits."
          lead="We’d rather you pick the right tool. Need scrollytelling or a full map editor today? Datawrapper and Flourish are the better choice. Publishing from code and agents is where we’re built to win."
        />
        <div className="lp-comparison-scroll pl-card">
          <table className="lp-comparison-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                {COMPARISON_TOOLS.map((tool) => (
                  <th
                    key={tool}
                    scope="col"
                    className={tool === 'Plotlume' ? 'is-ours' : undefined}
                  >
                    {tool}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td className="is-ours">
                    {row.ours.strong ? <Check size={14} aria-label="Yes" /> : null}
                    {row.ours.text}
                  </td>
                  {row.others.map((cell, i) => (
                    <td key={COMPARISON_TOOLS[i + 1]}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pl-body-s pl-faint lp-comparison-note">
          Competitor details from each vendor’s pricing and documentation pages, November 2026.{' '}
          <a href={`${GITHUB_URL}/issues`}>Corrections welcome on GitHub.</a>
        </p>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/comparison.css` with exactly this content:

```css
.lp-comparison {
  padding: 112px 0;
  border-top: 1px solid var(--pl-border);
}
.lp-comparison-scroll {
  overflow-x: auto;
}
.lp-comparison-table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;
  font-size: 13px;
}
.lp-comparison-table th,
.lp-comparison-table td {
  padding: 14px 20px;
  border-bottom: 1px solid var(--pl-border);
  text-align: left;
  vertical-align: top;
}
.lp-comparison-table tbody tr:last-child th,
.lp-comparison-table tbody tr:last-child td {
  border-bottom: 0;
}
.lp-comparison-table thead th {
  font-weight: 500;
}
.lp-comparison-table tbody th {
  width: 22%;
  font-weight: 500;
}
.lp-comparison-table td {
  color: var(--pl-text-2);
}
.lp-comparison-table .is-ours {
  width: 18%;
  background: var(--pl-brand-soft);
  color: var(--pl-text);
}
.lp-comparison-table thead .is-ours {
  color: var(--pl-brand);
}
.lp-comparison-table td.is-ours svg {
  margin-right: 8px;
  color: var(--pl-brand);
  vertical-align: -2px;
}
.lp-comparison-note {
  margin-top: 20px;
}
.lp-comparison-note a {
  color: inherit;
}

@media (max-width: 960px) {
  .lp-comparison {
    padding: 56px 0;
  }
}
```

3. Create `apps/web/src/landing/Comparison.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { COMPARISON_ROWS, Comparison } from './Comparison';

describe('Comparison', () => {
  it('compares four tools across eight rows', () => {
    const { container } = renderPage(<Comparison />);
    expect(screen.getByRole('heading', { name: 'Where Plotlume fits.' })).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Feature',
      'Plotlume',
      'Datawrapper',
      'Flourish',
      'Tako',
    ]);
    expect(screen.getAllByRole('rowheader')).toHaveLength(8);
    expect(container.querySelectorAll('td.is-ours')).toHaveLength(COMPARISON_ROWS.length);
    expect(screen.getAllByLabelText('Yes')).toHaveLength(
      COMPARISON_ROWS.filter((row) => row.ours.strong).length,
    );
    expect(screen.getByText('$9 credit pack')).toBeTruthy();
    expect(container.textContent).not.toContain('$15');
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/Comparison.tsx apps/web/src/landing/comparison.css apps/web/src/landing/Comparison.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "compares four tools across eight rows" is exercised THE SYSTEM SHALL do what that test asserts. (test: "compares four tools across eight rows")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T061`.
The last line must be `GATE PASS T061`. On `GATE FAIL T061 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T061` prints `GATE PASS T061`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T061: Build the comparison section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
