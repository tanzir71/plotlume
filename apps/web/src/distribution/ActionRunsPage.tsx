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
