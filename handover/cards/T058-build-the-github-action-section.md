# T058: Build the GitHub Action section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T058 (build), phase 9 |
| Depends on | T057 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/ActionSection.tsx`, `apps/web/src/landing/action-section.css`, `apps/web/src/landing/ActionSection.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T058`):

1. `pnpm --filter @plotlume/web test src/landing/ActionSection.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/ActionSection.tsx apps/web/src/landing/action-section.css apps/web/src/landing/ActionSection.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The dark "Charts that keep themselves current." band shows the plotlume.yml config, three stats and one Action run with two cache hits. It carries a Preview tag.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file. `GITHUB_URL` comes from `PublicShell` (T053).

## Contracts (do not modify)

```ts
// apps/web/src/components/PublicShell.tsx
export const GITHUB_URL = 'https://github.com/plotlume/plotlume';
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

/** Code window: header with file name and copy button, then highlighted, non-wrapping code. */
export function CodeBlock({
  filename,
  code,
  language,
  icon,
  meta,
  copy = true,
  className,
}: CodeBlockProps);

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });

/** Big number with a caption, as in "14 runs". */
export function Stat({ value, label }: { value: ReactNode; label: ReactNode });

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/landing/ActionSection.tsx` does not exist yet.
- `apps/web/src/landing/action-section.css` does not exist yet.
- `apps/web/src/landing/ActionSection.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/ActionSection.tsx` with exactly this content:

```tsx
import { ArrowRight, Check, GitBranch } from 'lucide-react';

import { GITHUB_URL } from '../components/PublicShell';
import { ButtonLink, CodeBlock, Container, Stat, Tag } from '../design/ui';
import './action-section.css';

export const ACTION_CONFIG = `charts:
  - id: signups
    data: data/signups.csv
    prompt: "Weekly signups, annotate the v2 launch"
    outputs: [svg, svg-dark, png, spec]
  - id: latency
    data: data/latency.csv
    prompt: "p95 latency by region, highlight the worst"
schedule: "0 6 * * 1"`;

export const ACTION_LOG = [
  { id: 'signups', change: 'data changed', result: 'regenerated', credits: 2 },
  { id: 'latency', change: 'unchanged', result: 'cache hit', credits: 0 },
  { id: 'revenue', change: 'unchanged', result: 'cache hit', credits: 0 },
] as const;

const STATS = [
  { value: '0', label: 'credits when the data hasn’t changed' },
  { value: '3', label: 'triggers: push, schedule, manual' },
  { value: '1', label: 'config file next to your data' },
] as const;

/** Dark band: the GitHub Action config and one run of it. */
export function ActionSection() {
  return (
    <section className="lp-action-section" data-theme="dark" aria-labelledby="action-title">
      <Container className="lp-action-grid">
        <div className="lp-action-copy">
          <p className="lp-action-eyebrow pl-mono-label">
            <GitBranch size={13} aria-hidden="true" /> plotlume/action{' '}
            <Tag tone="brand">Preview</Tag>
          </p>
          <h2 id="action-title" className="pl-display-m">
            Charts that keep themselves current.
          </h2>
          <p className="pl-body-l pl-muted">
            Commit a CSV and a one-line prompt. The Action regenerates only what changed, commits
            the SVGs and specs, and deploys your Pages site. Your API key lives in a repository
            secret, never in the page.
          </p>
          <div className="lp-action-stats">
            {STATS.map((stat) => (
              <Stat key={stat.label} value={stat.value} label={stat.label} />
            ))}
          </div>
          <ButtonLink
            href={GITHUB_URL}
            variant="secondary"
            icon={<ArrowRight size={14} aria-hidden="true" />}
          >
            Use the template repo
          </ButtonLink>
        </div>
        <div className="lp-action-files">
          <CodeBlock filename="plotlume.yml" language="yaml" code={ACTION_CONFIG} />
          <div className="lp-action-run pl-card">
            <div className="lp-action-run-head pl-mono-s">
              <span>
                <span className="lp-action-dot" aria-hidden="true" /> charts.yml · Monday 06:00 UTC
              </span>
              <span className="pl-faint">42s</span>
            </div>
            <table className="lp-action-table">
              <caption className="sr-only">Charts in the last run</caption>
              <tbody>
                {ACTION_LOG.map((row) => (
                  <tr key={row.id} data-result={row.result}>
                    <td>
                      <Check size={13} aria-hidden="true" /> {row.id}
                    </td>
                    <td>{row.change}</td>
                    <td>{row.result}</td>
                    <td>{row.credits} credits</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="lp-action-run-foot pl-mono-s pl-faint">
              → committed 4 files · deployed acme.github.io/metrics
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/action-section.css` with exactly this content:

```css
.lp-action-section {
  padding: 112px 0;
  background: var(--pl-canvas);
  color: var(--pl-text);
}
.lp-action-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr);
  gap: 64px;
  align-items: start;
}
.lp-action-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  color: var(--pl-brand);
}
.lp-action-copy h2 {
  margin: 0 0 20px;
}
.lp-action-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin: 32px 0;
}
.lp-action-stats > * {
  padding-top: 16px;
  border-top: 1px solid var(--pl-border);
}
.lp-action-files {
  display: grid;
  gap: 16px;
}
.lp-action-run {
  overflow: hidden;
}
.lp-action-run-head {
  display: flex;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.lp-action-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 6px;
  border-radius: 999px;
  background: var(--pl-positive);
}
.lp-action-table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--pl-mono);
  font-size: 12px;
}
.lp-action-table td {
  padding: 8px 16px;
  color: var(--pl-text-2);
}
.lp-action-table td:first-child {
  color: var(--pl-text);
}
.lp-action-table td:first-child svg {
  margin-right: 6px;
  color: var(--pl-positive);
  vertical-align: -2px;
}
.lp-action-table td:last-child {
  color: var(--pl-positive);
  text-align: right;
}
.lp-action-table tr[data-result='regenerated'] td:last-child {
  color: var(--pl-text);
}
.lp-action-table tr[data-result='cache hit'] td:nth-child(3) {
  color: var(--pl-text-3);
}
.lp-action-run-foot {
  margin: 0;
  padding: 12px 16px;
  border-top: 1px solid var(--pl-border);
}

@media (max-width: 960px) {
  .lp-action-section {
    padding: 56px 0;
  }
  .lp-action-grid {
    grid-template-columns: 1fr;
    gap: 32px;
  }
}
```

3. Create `apps/web/src/landing/ActionSection.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ACTION_CONFIG, ACTION_LOG, ActionSection } from './ActionSection';

describe('ActionSection', () => {
  it('renders a dark band with the config, the stats and one run', () => {
    const { container } = renderPage(<ActionSection />);
    expect(container.querySelector('section')!.getAttribute('data-theme')).toBe('dark');
    expect(
      screen.getByRole('heading', { name: 'Charts that keep themselves current.' }),
    ).toBeTruthy();
    expect(screen.getByText('Preview')).toBeTruthy();
    expect(container.querySelector('.pl-code')!.textContent).toContain(
      'outputs: [svg, svg-dark, png, spec]',
    );
    expect(ACTION_CONFIG).toContain('schedule: "0 6 * * 1"');
    expect(container.querySelectorAll('.lp-action-table tr')).toHaveLength(ACTION_LOG.length);
    expect(screen.getAllByText('cache hit')).toHaveLength(2);
    expect(screen.getByText('credits when the data hasn’t changed')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Use the template repo/ }).getAttribute('href')).toBe(
      'https://github.com/plotlume/plotlume',
    );
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/ActionSection.tsx apps/web/src/landing/action-section.css apps/web/src/landing/ActionSection.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "renders a dark band with the config, the stats and one run" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renders a dark band with the config, the stats and one run")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T058`.
The last line must be `GATE PASS T058`. On `GATE FAIL T058 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T058` prints `GATE PASS T058`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T058: Build the GitHub Action section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
