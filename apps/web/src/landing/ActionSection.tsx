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
