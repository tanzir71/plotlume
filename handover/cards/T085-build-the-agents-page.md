# T085: Build the agents page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T085 (build), phase 13 |
| Depends on | T084 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R19 |

**Create:** `apps/web/src/distribution/AgentsPage.tsx`, `apps/web/src/distribution/agents-page.css`, `apps/web/src/distribution/AgentsPage.test.tsx`

**Modify:** none

**Read only:** `apps/web/src/distribution/action-runs.css`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T085`):

1. `pnpm --filter @plotlume/web test src/distribution/AgentsPage.test.tsx` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/distribution/AgentsPage.tsx apps/web/src/distribution/agents-page.css apps/web/src/distribution/AgentsPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`/app/agents` shows client-specific connector steps, the MCP server URL, a switch per tool (publish and delete off by default), the daily credit limit and recent agent activity.

## Context

Module web-distribution. The MCP server is in preview, so the page says the activity is sample data. It imports `action-runs.css` for the shared layout.

## Contracts (do not modify)

```ts
// apps/web/src/design/samples.ts
export const AGENT_ACTIVITY = …;

export const AGENT_TOOLS: readonly AgentTool[];
```

```ts
// apps/web/src/design/ui.tsx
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

/** Segmented control (Figma "Segment"): one pressed button at a time. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'm',
}: {
  label: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'm' | 's';
});

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });

/** Switch (role="switch"). */
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
});
```

## Current state

- `apps/web/src/distribution/AgentsPage.tsx` does not exist yet.
- `apps/web/src/distribution/agents-page.css` does not exist yet.
- `apps/web/src/distribution/AgentsPage.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/distribution/AgentsPage.tsx` with exactly this content:

```tsx
import { Bot, Link2 } from 'lucide-react';
import { useState } from 'react';

import { AGENT_ACTIVITY, AGENT_TOOLS } from '../design/samples';
import { CopyButton, Segmented, Tag, Toggle } from '../design/ui';
import './action-runs.css';
import './agents-page.css';

export const MCP_URL = 'https://mcp.plotlume.com';

type Client = 'claude' | 'cursor' | 'codex' | 'chatgpt' | 'other';

export const CLIENT_STEPS: Readonly<Record<Client, string>> = {
  claude: 'Paste this server URL as a custom connector in Claude’s settings.',
  cursor: 'Add the server URL under Cursor Settings → MCP → Add new server.',
  codex: 'Add the server URL to the mcp_servers section of your Codex config.',
  chatgpt:
    'Add the server URL as a connector in ChatGPT’s settings, where your plan allows custom connectors.',
  other: 'Any MCP client that supports remote servers over HTTP can use this URL.',
};

/** Agents (MCP) at /app/agents: connect a client, choose the tools agents may use, cap their spend. */
export function AgentsPage() {
  const [client, setClient] = useState<Client>('claude');
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(AGENT_TOOLS.map((tool) => [tool.name, tool.enabledByDefault])),
  );
  const [limit, setLimit] = useState(200);
  return (
    <main id="main" className="dist-page ag-page">
      <div className="dist-main">
        <p className="dist-eyebrow">
          <Tag tone="brand">Preview</Tag>
          <span className="pl-body-s pl-muted">Sample activity. The MCP server is in preview.</span>
        </p>
        <h1 className="pl-h1">Connect an agent</h1>
        <p className="pl-body-m pl-muted">
          Let Claude, Cursor, Codex or any MCP client create and publish charts on your behalf. You
          stay in control of what it can do and spend.
        </p>
        <Segmented
          label="Client"
          value={client}
          onChange={setClient}
          options={[
            { value: 'claude', label: 'Claude' },
            { value: 'cursor', label: 'Cursor' },
            { value: 'codex', label: 'Codex' },
            { value: 'chatgpt', label: 'ChatGPT' },
            { value: 'other', label: 'Other' },
          ]}
        />
        <ol className="dist-steps">
          <li>
            <span className="dist-step-mark">1</span>
            <div>
              <h2 className="pl-h4">Add Plotlume as a custom connector</h2>
              <p className="pl-body-s pl-muted">{CLIENT_STEPS[client]}</p>
              <div className="ag-url">
                <Link2 size={14} aria-hidden="true" />
                <span className="pl-mono-m">{MCP_URL}</span>
                <CopyButton text={MCP_URL} label="Copy" />
              </div>
            </div>
          </li>
          <li>
            <span className="dist-step-mark is-next">2</span>
            <div>
              <h2 className="pl-h4">Sign in when prompted</h2>
              <p className="pl-body-s pl-muted">
                OAuth, scoped to this workspace. There’s no API key to paste into a chat.
              </p>
            </div>
          </li>
          <li>
            <span className="dist-step-mark is-next">3</span>
            <div>
              <h2 className="pl-h4">Ask for a chart</h2>
              <p className="ag-quote pl-body-s">
                “Chart weekly signups from data/signups.csv, annotate the April launch, and add it
                to the README.”
              </p>
            </div>
          </li>
        </ol>
      </div>
      <aside className="dist-side" aria-label="Agent settings">
        <section className="ag-tools pl-card" aria-labelledby="agent-tools-title">
          <h2 id="agent-tools-title" className="pl-label-m">
            Tools agents can use
          </h2>
          <ul>
            {AGENT_TOOLS.map((tool) => (
              <li key={tool.name}>
                <div>
                  <span className="pl-mono-m">{tool.name}</span>
                  <span className="pl-body-s pl-muted">{tool.description}</span>
                </div>
                <Toggle
                  label={tool.name}
                  checked={enabled[tool.name] ?? false}
                  onChange={(checked) =>
                    setEnabled((current) => ({ ...current, [tool.name]: checked }))
                  }
                />
              </li>
            ))}
          </ul>
          <label className="ag-limit">
            <span className="pl-body-s">Daily credit limit for agents</span>
            <input
              type="number"
              min={0}
              step={10}
              value={limit}
              onChange={(event) => setLimit(Math.max(0, Number(event.target.value) || 0))}
            />
          </label>
          <p className="ag-limit-note pl-body-s pl-muted">
            Agents stop and ask you once the limit is reached.
          </p>
        </section>
        <section className="ag-activity pl-card" aria-labelledby="agent-activity-title">
          <h2 id="agent-activity-title" className="pl-label-m">
            Recent agent activity
          </h2>
          <ul>
            {AGENT_ACTIVITY.map((item) => (
              <li key={item.action}>
                <Bot size={14} aria-hidden="true" />
                <strong className="pl-body-s">{item.client}</strong>
                <span className="pl-mono-s pl-muted">{item.action}</span>
                <span className="pl-body-s pl-faint">{item.when}</span>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </main>
  );
}
```

2. Create `apps/web/src/distribution/agents-page.css` with exactly this content:

```css
.ag-page .pl-segment {
  margin-top: 24px;
}
.dist-step-mark.is-next {
  border: 1.5px solid var(--pl-border-strong);
  background: transparent;
  color: var(--pl-text-2);
}
.ag-url {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 540px;
  padding: 8px 8px 8px 14px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
}
.ag-url .pl-mono-m {
  flex: 1;
}
.ag-quote {
  max-width: 540px;
  padding: 12px 14px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-sunken);
}
.ag-tools h2,
.ag-activity h2 {
  margin: 0;
  padding: 14px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.ag-tools ul,
.ag-activity ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ag-tools li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.ag-tools li > div {
  display: grid;
  gap: 2px;
}
.ag-limit {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px 4px;
}
.ag-limit input {
  width: 72px;
  height: 34px;
  padding: 0 8px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-sm);
  background: var(--pl-surface);
  color: var(--pl-text);
  font-family: var(--pl-mono);
  text-align: center;
}
.ag-limit-note {
  margin: 0;
  padding: 0 16px 14px;
}
.ag-activity li {
  display: grid;
  grid-template-columns: 16px auto 1fr auto;
  gap: 8px;
  align-items: baseline;
  padding: 10px 16px;
  border-bottom: 1px solid var(--pl-border);
}
.ag-activity li:last-child {
  border-bottom: 0;
}
```

3. Create `apps/web/src/distribution/AgentsPage.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AGENT_TOOLS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { AgentsPage, CLIENT_STEPS } from './AgentsPage';

describe('AgentsPage', () => {
  it('switches client instructions and toggles tools', () => {
    renderPage(<AgentsPage />, '/app/agents');
    expect(screen.getByText(CLIENT_STEPS.claude)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cursor' }));
    expect(screen.getByText(CLIENT_STEPS.cursor)).toBeTruthy();
    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(AGENT_TOOLS.length);
    const publish = screen.getByRole('switch', { name: 'publish_chart' });
    expect(publish.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(publish);
    expect(publish.getAttribute('aria-checked')).toBe('true');
    const limit = screen.getByRole('spinbutton', {
      name: 'Daily credit limit for agents',
    }) as HTMLInputElement;
    fireEvent.change(limit, { target: { value: '-5' } });
    expect(limit.value).toBe('0');
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/distribution/AgentsPage.tsx apps/web/src/distribution/agents-page.css apps/web/src/distribution/AgentsPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "switches client instructions and toggles tools" is exercised THE SYSTEM SHALL do what that test asserts. (test: "switches client instructions and toggles tools")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T085`.
The last line must be `GATE PASS T085`. On `GATE FAIL T085 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T085` prints `GATE PASS T085`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T085: Build the agents page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
