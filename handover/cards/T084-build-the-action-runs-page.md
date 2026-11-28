# T084: Build the Action runs page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T084 (build), phase 13 |
| Depends on | C12 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R19 |

**Create:** `apps/web/src/distribution/ActionRunsPage.tsx`, `apps/web/src/distribution/action-runs.css`, `apps/web/src/distribution/ActionRunsPage.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T084`):

1. `pnpm --filter @plotlume/web test src/distribution/ActionRunsPage.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/distribution/ActionRunsPage.tsx apps/web/src/distribution/action-runs.css apps/web/src/distribution/ActionRunsPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/app/action` explains the two setup steps with the workflow file to copy, and shows this month's stats, the sample runs for acme/metrics and how the cache key works.

## Context

Module web-distribution. The GitHub Action is in preview, so the page says the runs are sample data. `action-runs.css` also holds the shared `dist-` layout used by the agents page.

## Contracts (do not modify)

```ts
// apps/web/src/components/PublicShell.tsx
export const GITHUB_URL = 'https://github.com/plotlume/plotlume';
```

```ts
// apps/web/src/design/samples.ts
export const ACTION_MONTH = { runs: 14, cacheHits: 9, credits: 22 } as const;

export const ACTION_REPO = 'acme/metrics';

export const ACTION_RUNS: readonly ActionRun[];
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

/** Big number with a caption, as in "14 runs". */
export function Stat({ value, label }: { value: ReactNode; label: ReactNode });

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/distribution/ActionRunsPage.tsx` does not exist yet.
- `apps/web/src/distribution/action-runs.css` does not exist yet.
- `apps/web/src/distribution/ActionRunsPage.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/distribution/ActionRunsPage.tsx` with exactly this content:

```tsx
import { ArrowRight, Check, ExternalLink, RefreshCw, TriangleAlert } from 'lucide-react';

import { GITHUB_URL } from '../components/PublicShell';
import { ACTION_MONTH, ACTION_REPO, ACTION_RUNS } from '../design/samples';
import { ButtonLink, CodeBlock, CopyButton, Stat, Tag } from '../design/ui';
import './action-runs.css';

export const WORKFLOW_YAML = `name: charts
on:
  push:
    paths: ["data/**", "plotlume.yml"]
  schedule:
    - cron: "0 6 * * 1"
  workflow_dispatch:
permissions:
  contents: write
  pages: write
  id-token: write
jobs:
  charts:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: plotlume/action@v1
        with:
          config: plotlume.yml
          api-key: \${{ secrets.PLOTLUME_API_KEY }}
          deploy-pages: true`;

/** Action runs at /app/action: set up the GitHub Action and read its recent runs (sample data while in preview). */
export function ActionRunsPage() {
  return (
    <main id="main" className="dist-page dist-action">
      <div className="dist-main">
        <p className="dist-eyebrow">
          <Tag tone="brand">Preview</Tag>
          <span className="pl-body-s pl-muted">Sample runs. The GitHub Action is in preview.</span>
        </p>
        <h1 className="pl-h1">Keep charts current with GitHub Actions</h1>
        <p className="pl-body-m pl-muted">
          Charts regenerate when data changes and deploy to GitHub Pages. Unchanged data is a cache
          hit and costs nothing.
        </p>
        <ol className="dist-steps">
          <li data-done="true">
            <span className="dist-step-mark">
              <Check size={14} aria-hidden="true" />
            </span>
            <div>
              <h2 className="pl-h4">Create a repository secret</h2>
              <p className="pl-body-s pl-muted">
                Add an API key as PLOTLUME_API_KEY under Settings → Secrets and variables → Actions.
                Create one on the API keys page; it is shown once.
              </p>
              <ButtonLink to="/app/api-keys" variant="secondary" size="s">
                Create an API key
              </ButtonLink>
            </div>
          </li>
          <li>
            <span className="dist-step-mark">2</span>
            <div>
              <h2 className="pl-h4">Add the workflow</h2>
              <p className="pl-body-s pl-muted">
                Commit this file. It runs on data changes, every Monday, or by hand.
              </p>
              <CodeBlock
                filename=".github/workflows/charts.yml"
                language="yaml"
                code={WORKFLOW_YAML}
              />
              <div className="dist-actions">
                <CopyButton text={WORKFLOW_YAML} label="Copy workflow" />
                <ButtonLink
                  href={GITHUB_URL}
                  variant="ghost"
                  size="s"
                  icon={<ArrowRight size={14} aria-hidden="true" />}
                >
                  Use the template repo
                </ButtonLink>
              </div>
            </div>
          </li>
        </ol>
      </div>
      <aside className="dist-side" aria-label="Runs">
        <p className="pl-label-s pl-muted">This month</p>
        <div className="dist-stats pl-card">
          <Stat value={String(ACTION_MONTH.runs)} label="runs" />
          <Stat value={String(ACTION_MONTH.cacheHits)} label="cache hits" />
          <Stat value={String(ACTION_MONTH.credits)} label="credits used" />
        </div>
        <section className="dist-runs pl-card" aria-label={`Runs for ${ACTION_REPO}`}>
          <header>
            <h2 className="pl-label-m">{ACTION_REPO}</h2>
            <ExternalLink size={14} aria-hidden="true" />
          </header>
          <ol>
            {ACTION_RUNS.map((run) => (
              <li key={run.when} data-status={run.status}>
                {run.status === 'ok' ? (
                  <Check size={14} aria-label="Succeeded" />
                ) : (
                  <TriangleAlert size={14} aria-label="Failed" />
                )}
                <div>
                  <p className="pl-body-s">
                    <strong>{run.when}</strong>{' '}
                    <span className="pl-mono-s pl-faint">{run.trigger}</span>
                  </p>
                  <p className="pl-body-s dist-run-summary">{run.summary}</p>
                </div>
                <span className="pl-mono-s pl-faint">{run.credits} cr</span>
              </li>
            ))}
          </ol>
        </section>
        <p className="dist-cache pl-card pl-body-s pl-muted">
          <RefreshCw size={14} aria-hidden="true" />
          Cache key = data hash + prompt + spec version. Change any of them and only that chart
          regenerates.
        </p>
      </aside>
    </main>
  );
}
```

2. Create `apps/web/src/distribution/action-runs.css` with exactly this content:

```css
.dist-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 32px;
  align-items: start;
  padding: 32px 40px 48px;
}
.dist-main h1 {
  margin: 12px 0 8px;
}
.dist-main > p {
  max-width: 600px;
  margin: 0;
}
.dist-eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
}
.dist-steps {
  display: grid;
  gap: 28px;
  margin: 32px 0 0;
  padding: 0;
  list-style: none;
}
.dist-steps > li {
  display: grid;
  grid-template-columns: 28px 1fr;
  gap: 12px;
}
.dist-steps h2 {
  margin: 2px 0 6px;
}
.dist-steps p {
  margin: 0 0 12px;
}
.dist-step-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: var(--pl-text);
  color: var(--pl-canvas);
  font-size: 12px;
}
.dist-steps li[data-done='true'] .dist-step-mark {
  background: var(--pl-positive-soft);
  color: var(--pl-positive);
}
.dist-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.dist-side {
  display: grid;
  gap: 12px;
}
.dist-side > .pl-label-s {
  margin: 0;
}
.dist-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  padding: 16px;
}
.dist-runs header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.dist-runs h2 {
  margin: 0;
}
.dist-runs ol {
  margin: 0;
  padding: 0;
  list-style: none;
}
.dist-runs li {
  display: grid;
  grid-template-columns: 18px 1fr auto;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.dist-runs li:last-child {
  border-bottom: 0;
}
.dist-runs li > svg {
  margin-top: 3px;
  color: var(--pl-positive);
}
.dist-runs li[data-status='failed'] > svg,
.dist-runs li[data-status='failed'] .dist-run-summary {
  color: var(--pl-danger);
}
.dist-runs p {
  margin: 0;
}
.dist-cache {
  display: flex;
  gap: 10px;
  margin: 0;
  padding: 14px 16px;
}
.dist-cache svg {
  flex: none;
  margin-top: 2px;
}

@media (max-width: 1100px) {
  .dist-page {
    grid-template-columns: 1fr;
    padding: 20px 16px;
  }
}
```

3. Create `apps/web/src/distribution/ActionRunsPage.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ACTION_RUNS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { ActionRunsPage, WORKFLOW_YAML } from './ActionRunsPage';

describe('ActionRunsPage', () => {
  it('shows the setup steps, workflow and sample runs', () => {
    const { container } = renderPage(<ActionRunsPage />, '/app/action');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Keep charts current with GitHub Actions' }),
    ).toBeTruthy();
    expect(screen.getByText('Preview')).toBeTruthy();
    expect(WORKFLOW_YAML).toContain('uses: plotlume/action@v1');
    expect(screen.getByRole('button', { name: 'Copy workflow' })).toBeTruthy();
    expect(container.querySelectorAll('.dist-runs li')).toHaveLength(ACTION_RUNS.length);
    expect(screen.getByLabelText('Failed')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Create an API key' }).getAttribute('href')).toBe(
      '/app/api-keys',
    );
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/distribution/ActionRunsPage.tsx apps/web/src/distribution/action-runs.css apps/web/src/distribution/ActionRunsPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the setup steps, workflow and sample runs" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the setup steps, workflow and sample runs")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T084`.
The last line must be `GATE PASS T084`. On `GATE FAIL T084 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T084` prints `GATE PASS T084`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T084: Build the Action runs page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
