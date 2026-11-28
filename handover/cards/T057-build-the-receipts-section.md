# T057: Build the receipts section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T057 (build), phase 9 |
| Depends on | T056 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/Receipts.tsx`, `apps/web/src/landing/receipts.css`, `apps/web/src/landing/Receipts.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T057`):

1. `pnpm --filter @plotlume/web test src/landing/Receipts.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/Receipts.tsx apps/web/src/landing/receipts.css apps/web/src/landing/Receipts.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "Every finding has a receipt." section explains the three guarantees and shows one finding traced to rows 13 and 14 of the signups data with the recomputed check.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file.

## Contracts (do not modify)

```ts
// apps/web/src/design/samples.ts
/** data/signups.csv: 26 weekly rows, 4 columns (week_of date, signups number, plan text, source text). */
export const SIGNUPS_ROWS: readonly ScalarRow[];
```

```ts
// apps/web/src/design/ui.tsx
/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });

/** Numbered finding with its receipt line (Figma "Finding"). */
export function FindingItem({
  index,
  text,
  receipt,
  status = 'verified',
}: {
  index: number;
  text: ReactNode;
  receipt: string;
  status?: 'verified' | 'flagged';
});
```

## Current state

- `apps/web/src/landing/Receipts.tsx` does not exist yet.
- `apps/web/src/landing/receipts.css` does not exist yet.
- `apps/web/src/landing/Receipts.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/Receipts.tsx` with exactly this content:

```tsx
import { Check, Lock, ShieldCheck, TriangleAlert } from 'lucide-react';

import { SIGNUPS_ROWS } from '../design/samples';
import { Container, FindingItem } from '../design/ui';
import './receipts.css';

const POINTS = [
  {
    icon: ShieldCheck,
    title: 'Recomputed, not trusted',
    text: 'Each finding links to the rows and columns it came from. Failed checks never reach an embed.',
  },
  {
    icon: TriangleAlert,
    title: 'Misleading-chart checks',
    text: 'Truncated baselines, partial periods and crowded pies are flagged before you publish.',
  },
  {
    icon: Lock,
    title: 'Your rows stay yours',
    text: 'Prompts and raw data are processed in memory and never stored. Delete a chart and its data goes with it.',
  },
] as const;

const NOTES: Readonly<Record<number, string>> = { 13: 'week before', 14: 'launch week' };

/** "Every finding has a receipt.": a finding traced to the rows and the server-side check. */
export function Receipts() {
  const rows = [12, 13, 14, 15].map((n) => ({ n, row: SIGNUPS_ROWS[n - 1]! }));
  return (
    <section className="lp-receipts" aria-labelledby="receipts-title">
      <Container className="lp-receipts-grid">
        <div>
          <h2 id="receipts-title" className="pl-display-m">
            Every finding has a receipt.
          </h2>
          <p className="pl-body-l lp-receipts-lead">
            The model proposes a plan. The server runs it, recomputes every number in every
            sentence, and drops anything that doesn’t match your rows. What ships is checked, not
            guessed.
          </p>
          <ul className="lp-receipts-points">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="lp-receipts-icon">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="pl-label-m">{title}</h3>
                  <p className="pl-body-s pl-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="lp-receipt-card pl-card">
          <ol className="lp-receipt-finding">
            <FindingItem
              index={2}
              text="Launch week hit 1,084, up 69% on the week before."
              receipt="rows 13, 14 · signups · recomputed"
            />
          </ol>
          <div className="lp-receipt-table">
            <div className="lp-receipt-table-head pl-mono-s">
              <span>data/signups.csv</span>
              <span className="pl-faint">rows 12–15 of 26</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>row</th>
                  <th>week_of</th>
                  <th>signups</th>
                  <th>
                    <span className="sr-only">note</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ n, row }) => (
                  <tr key={n} className={NOTES[n] ? 'is-cited' : undefined}>
                    <td>{n}</td>
                    <td>{String(row['week_of'])}</td>
                    <td>{Number(row['signups']).toLocaleString('en-US')}</td>
                    <td>{NOTES[n] ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lp-receipt-check pl-mono-s">
            <p>
              <span className="pl-faint">check</span> 1,084 ÷ 640 − 1 = 0.694 → “up 69%”
              <span className="lp-receipt-match">
                <Check size={13} aria-hidden="true" /> match
              </span>
            </p>
            <p className="pl-body-s pl-faint">
              Deterministic: the check runs on the server, without a model.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/receipts.css` with exactly this content:

```css
.lp-receipts {
  padding: 96px 0;
  border-top: 1px solid var(--pl-border);
}
.lp-receipts-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr);
  gap: 64px;
  align-items: center;
}
.lp-receipts-lead {
  margin: 24px 0 32px;
}
.lp-receipts-points {
  display: grid;
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.lp-receipts-points li {
  display: flex;
  gap: 14px;
}
.lp-receipts-points h3 {
  margin: 0 0 4px;
}
.lp-receipts-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-sm);
  background: var(--pl-surface);
}
.lp-receipt-card {
  overflow: hidden;
  box-shadow: var(--pl-shadow);
}
.lp-receipt-finding {
  margin: 0;
  padding: 24px;
  list-style: none;
  border-bottom: 1px solid var(--pl-border);
}
.lp-receipt-table {
  padding: 20px 24px;
}
.lp-receipt-table-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}
.lp-receipt-table table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--pl-mono);
  font-size: 13px;
}
.lp-receipt-table th {
  padding: 8px 12px;
  border-bottom: 1px solid var(--pl-border);
  color: var(--pl-text-3);
  font-size: 11px;
  font-weight: 400;
  text-align: left;
}
.lp-receipt-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--pl-border);
}
.lp-receipt-table td:first-child {
  color: var(--pl-text-3);
}
.lp-receipt-table td:last-child {
  color: var(--pl-warning);
  font-size: 11px;
}
.lp-receipt-table tr.is-cited td {
  background: var(--pl-highlight);
}
.lp-receipt-table tr.is-cited td:first-child {
  box-shadow: inset 2px 0 0 var(--pl-warning);
}
.lp-receipt-check {
  padding: 16px 24px;
  border-top: 1px solid var(--pl-border);
  background: var(--pl-canvas);
}
.lp-receipt-check p {
  display: flex;
  gap: 12px;
  margin: 0;
}
.lp-receipt-check p + p {
  margin-top: 8px;
}
.lp-receipt-match {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  color: var(--pl-positive);
}

@media (max-width: 960px) {
  .lp-receipts {
    padding: 56px 0;
  }
  .lp-receipts-grid {
    grid-template-columns: 1fr;
    gap: 32px;
  }
}
```

3. Create `apps/web/src/landing/Receipts.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { Receipts } from './Receipts';

describe('Receipts', () => {
  it('highlights the two rows the finding cites and shows the check', () => {
    const { container } = renderPage(<Receipts />);
    const cited = [...container.querySelectorAll('tr.is-cited')].map(
      (row) => row.firstElementChild?.textContent,
    );
    expect(cited).toEqual(['13', '14']);
    expect(container.querySelectorAll('.lp-receipt-table tbody tr')).toHaveLength(4);
    expect(screen.getByText(/1,084 ÷ 640/)).toBeTruthy();
    expect(screen.getByText('match')).toBeTruthy();
  });

  it('explains the three guarantees', () => {
    renderPage(<Receipts />);
    for (const name of [
      'Recomputed, not trusted',
      'Misleading-chart checks',
      'Your rows stay yours',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/Receipts.tsx apps/web/src/landing/receipts.css apps/web/src/landing/Receipts.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "highlights the two rows the finding cites and shows the check" is exercised THE SYSTEM SHALL do what that test asserts. (test: "highlights the two rows the finding cites and shows the check")
- WHEN the behaviour in "explains the three guarantees" is exercised THE SYSTEM SHALL do what that test asserts. (test: "explains the three guarantees")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T057`.
The last line must be `GATE PASS T057`. On `GATE FAIL T057 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T057` prints `GATE PASS T057`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T057: Build the receipts section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
