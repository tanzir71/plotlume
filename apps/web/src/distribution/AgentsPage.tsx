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
