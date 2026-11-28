# T059: Build the agents section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T059 (build), phase 9 |
| Depends on | T058 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/AgentsSection.tsx`, `apps/web/src/landing/agents-section.css`, `apps/web/src/landing/AgentsSection.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T059`):

1. `pnpm --filter @plotlume/web test src/landing/AgentsSection.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/AgentsSection.tsx apps/web/src/landing/agents-section.css apps/web/src/landing/AgentsSection.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "Agents can publish, not just sketch." section shows an agent conversation with two MCP tool calls and the four default tools, with links to the MCP setup page and the docs.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file.

## Contracts (do not modify)

```ts
// apps/web/src/design/samples.ts
export const AGENT_TOOLS: readonly AgentTool[];
```

```ts
// apps/web/src/design/thumbs.tsx
/** Renders at the fixed 240×150 thumbnail size; `.pl-thumb svg` scales it to the cell width. */
export function ChartThumb({ type }: { type: ChartTypeV2 });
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

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/landing/AgentsSection.tsx` does not exist yet.
- `apps/web/src/landing/agents-section.css` does not exist yet.
- `apps/web/src/landing/AgentsSection.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/AgentsSection.tsx` with exactly this content:

```tsx
import { ArrowRight, Terminal } from 'lucide-react';

import { AGENT_TOOLS } from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { ButtonLink, Container, Tag } from '../design/ui';
import './agents-section.css';

const LISTED_TOOLS = ['create_chart', 'edit_chart', 'export_chart', 'get_chart'];

export const AGENT_TOOL_ROWS = [
  { name: 'create_chart', text: 'Data and a prompt in; spec, image link and findings out' },
  { name: 'edit_chart', text: 'Change a chart in plain words for a fraction of the cost' },
  { name: 'export_chart', text: 'SVG, PNG, HTML, spec JSON or Mermaid' },
  { name: 'get_chart', text: 'Read the current version and its receipts' },
] as const;

/** "Agents can publish, not just sketch.": an agent conversation and the MCP tools it used. */
export function AgentsSection() {
  const enabled = AGENT_TOOLS.filter((tool) => LISTED_TOOLS.includes(tool.name));
  return (
    <section className="lp-agents-section" aria-labelledby="agents-title">
      <Container className="lp-agents-grid">
        <div className="lp-agents-chat pl-card" aria-label="Example agent conversation">
          <p className="pl-eyebrow">You</p>
          <p className="pl-body-m">
            Chart weekly signups from data/signups.csv and put it in the README.
          </p>
          <div className="lp-agents-call">
            <div className="lp-agents-call-head pl-mono-s">
              <span>
                <Terminal size={12} aria-hidden="true" /> plotlume · create_chart
              </span>
              <span className="pl-faint">flash · 2 credits</span>
            </div>
            <div className="lp-agents-call-body">
              <ChartThumb type="area" />
              <p className="pl-mono-s pl-muted">
                spec v2 · area · 26 rows
                <br />3 of 3 findings verified
                <br />
                plotlume.com/c/7xk9/v1.svg
              </p>
            </div>
          </div>
          <div className="lp-agents-call">
            <div className="lp-agents-call-head pl-mono-s">
              <span>
                <Terminal size={12} aria-hidden="true" /> plotlume · export_chart
              </span>
              <span className="pl-faint">svg, svg-dark</span>
            </div>
            <p className="lp-agents-call-files pl-mono-s pl-muted">
              charts/signups.svg
              <br />
              charts/signups.dark.svg
            </p>
          </div>
          <p className="pl-eyebrow">Agent</p>
          <p className="pl-body-m">
            Added the chart to README.md with alt text. Signups grew 2.8× since January, and launch
            week hit 1,084.
          </p>
        </div>
        <div className="lp-agents-copy">
          <Tag tone="brand">Preview</Tag>
          <h2 id="agents-title" className="pl-display-m">
            Agents can publish, not just sketch.
          </h2>
          <p className="pl-body-l pl-muted">
            Chat assistants already draw throwaway charts. Plotlume gives them a tool that returns a
            versioned spec, a stable image link and findings they can quote without making things
            up.
          </p>
          <table className="lp-agents-tools">
            <caption className="sr-only">MCP tools enabled by default</caption>
            <tbody>
              {AGENT_TOOL_ROWS.map((row) => (
                <tr key={row.name}>
                  <th scope="row" className="pl-mono-s">
                    {row.name}
                  </th>
                  <td className="pl-body-s pl-muted">{row.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pl-body-s pl-faint">
            {enabled.length} tools on by default. Publishing and deleting stay off until you allow
            them.
          </p>
          <div className="lp-agents-actions">
            <ButtonLink
              to="/app/agents"
              variant="secondary"
              icon={<ArrowRight size={14} aria-hidden="true" />}
            >
              MCP setup guide
            </ButtonLink>
            <ButtonLink to="/docs" variant="ghost">
              Read the docs
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/agents-section.css` with exactly this content:

```css
.lp-agents-section {
  padding: 112px 0;
  border-top: 1px solid var(--pl-border);
}
.lp-agents-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 64px;
  align-items: center;
}
.lp-agents-chat {
  display: grid;
  gap: 12px;
  padding: 24px;
  box-shadow: var(--pl-shadow);
}
.lp-agents-chat > p {
  margin: 0;
}
.lp-agents-call {
  overflow: hidden;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-canvas);
}
.lp-agents-call-head {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--pl-border);
}
.lp-agents-call-head span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.lp-agents-call-body {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 16px;
  align-items: center;
  padding: 12px;
}
.lp-agents-call-body p,
.lp-agents-call-files {
  margin: 0;
  line-height: 18px;
}
.lp-agents-call-files {
  padding: 10px 12px;
}
.lp-agents-copy {
  display: grid;
  justify-items: start;
  gap: 20px;
}
.lp-agents-copy h2,
.lp-agents-copy p {
  margin: 0;
}
.lp-agents-tools {
  width: 100%;
  border-collapse: collapse;
}
.lp-agents-tools th,
.lp-agents-tools td {
  padding: 12px 0;
  border-top: 1px solid var(--pl-border);
  text-align: left;
}
.lp-agents-tools tr:last-child th,
.lp-agents-tools tr:last-child td {
  border-bottom: 1px solid var(--pl-border);
}
.lp-agents-tools th {
  width: 140px;
  font-weight: 400;
}
.lp-agents-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 960px) {
  .lp-agents-section {
    padding: 56px 0;
  }
  .lp-agents-grid {
    grid-template-columns: 1fr;
    gap: 32px;
  }
  .lp-agents-copy {
    order: -1;
  }
}
```

3. Create `apps/web/src/landing/AgentsSection.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { AGENT_TOOL_ROWS, AgentsSection } from './AgentsSection';

describe('AgentsSection', () => {
  it('shows an agent conversation with two tool calls', () => {
    const { container } = renderPage(<AgentsSection />);
    expect(
      screen.getByRole('heading', { name: 'Agents can publish, not just sketch.' }),
    ).toBeTruthy();
    expect(container.querySelectorAll('.lp-agents-call')).toHaveLength(2);
    expect(screen.getByText(/plotlume · create_chart/)).toBeTruthy();
    expect(screen.getByText(/plotlume · export_chart/)).toBeTruthy();
  });

  it('lists the four default tools and links to the setup guide', () => {
    renderPage(<AgentsSection />);
    expect(screen.getAllByRole('rowheader').map((th) => th.textContent)).toEqual(
      AGENT_TOOL_ROWS.map((row) => row.name),
    );
    expect(screen.getByText(/4 tools on by default/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /MCP setup guide/ }).getAttribute('href')).toBe(
      '/app/agents',
    );
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/AgentsSection.tsx apps/web/src/landing/agents-section.css apps/web/src/landing/AgentsSection.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows an agent conversation with two tool calls" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows an agent conversation with two tool calls")
- WHEN the behaviour in "lists the four default tools and links to the setup guide" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists the four default tools and links to the setup guide")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T059`.
The last line must be `GATE PASS T059`. On `GATE FAIL T059 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T059` prints `GATE PASS T059`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T059: Build the agents section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
