# T063: Build the questions section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T063 (build), phase 9 |
| Depends on | T062 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/Questions.tsx`, `apps/web/src/landing/questions.css`, `apps/web/src/landing/Questions.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T063`):

1. `pnpm --filter @plotlume/web test src/landing/Questions.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/Questions.tsx apps/web/src/landing/questions.css apps/web/src/landing/Questions.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "Questions, answered." section shows five questions with their answers in full and links to GitHub issues.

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
```

## Current state

- `apps/web/src/landing/Questions.tsx` does not exist yet.
- `apps/web/src/landing/questions.css` does not exist yet.
- `apps/web/src/landing/Questions.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/Questions.tsx` with exactly this content:

```tsx
import { GITHUB_URL } from '../components/PublicShell';
import { Container } from '../design/ui';
import './questions.css';

export const QUESTIONS = [
  {
    q: 'Do I need an API key to show a chart?',
    a: 'No. Exported files and the <plotlume-chart> element render without one. Keys are only for AI generation, and they belong on your server or in a GitHub secret.',
  },
  {
    q: 'What happens to my data?',
    a: 'Prompts and raw rows are processed in memory and never stored. Plotlume keeps only the chart’s transformed data, spec and findings, and deleting a chart scrubs them.',
  },
  {
    q: 'Which charts can it make?',
    a: '46 types in eight families: change over time, comparison, part to whole, distribution, relationship, flow, maps, and numbers and tables. Plotlume recommends the one that fits your columns, explains why, and lets you switch for free.',
  },
  {
    q: 'Can I change what the AI made?',
    a: 'Yes. Ask for a change in plain words, adjust it in the inspector, or edit the spec file directly. Inspector edits cost nothing.',
  },
  {
    q: 'What if a finding is wrong?',
    a: 'Every number is recomputed from your rows before it’s shown. Findings that fail the check are flagged in the studio and never published.',
  },
] as const;

/** "Questions, answered.": answers shown in full, no accordions. */
export function Questions() {
  return (
    <section className="lp-questions" aria-labelledby="questions-title">
      <Container className="lp-questions-grid">
        <div>
          <h2 id="questions-title" className="pl-display-m">
            Questions,
            <br />
            answered.
          </h2>
          <p className="pl-body-m pl-muted">
            Still unsure? <a href={`${GITHUB_URL}/issues`}>Open an issue on GitHub.</a> A human
            reads every one.
          </p>
        </div>
        <dl className="lp-questions-list">
          {QUESTIONS.map((item) => (
            <div key={item.q}>
              <dt className="pl-label-m">{item.q}</dt>
              <dd className="pl-body-s pl-muted">{item.a}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/questions.css` with exactly this content:

```css
.lp-questions {
  padding: 112px 0;
  border-top: 1px solid var(--pl-border);
}
.lp-questions-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.6fr) minmax(0, 1fr);
  gap: 64px;
}
.lp-questions h2 {
  margin: 0 0 16px;
}
.lp-questions a {
  color: inherit;
}
.lp-questions-list {
  margin: 0;
}
.lp-questions-list div {
  padding: 20px 0;
  border-top: 1px solid var(--pl-border);
}
.lp-questions-list div:last-child {
  border-bottom: 1px solid var(--pl-border);
}
.lp-questions-list dd {
  margin: 8px 0 0;
}

@media (max-width: 960px) {
  .lp-questions {
    padding: 56px 0;
  }
  .lp-questions-grid {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
```

3. Create `apps/web/src/landing/Questions.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { QUESTIONS, Questions } from './Questions';

describe('Questions', () => {
  it('shows every answer without a disclosure', () => {
    const { container } = renderPage(<Questions />);
    expect(container.querySelectorAll('dt')).toHaveLength(QUESTIONS.length);
    expect(container.querySelector('details')).toBeNull();
    expect(screen.getByText(QUESTIONS[0].a)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Open an issue on GitHub.' }).getAttribute('href'),
    ).toBe('https://github.com/plotlume/plotlume/issues');
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/Questions.tsx apps/web/src/landing/questions.css apps/web/src/landing/Questions.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows every answer without a disclosure" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows every answer without a disclosure")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T063`.
The last line must be `GATE PASS T063`. On `GATE FAIL T063 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T063` prints `GATE PASS T063`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T063: Build the questions section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
