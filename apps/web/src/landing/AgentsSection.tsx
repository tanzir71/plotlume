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
