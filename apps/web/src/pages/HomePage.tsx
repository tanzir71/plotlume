import { Link } from 'react-router-dom';

import { InsightCard } from '../components/InsightCard';
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { revenueInsight, revenueSpec } from '../data/fixtures';

const requestCode = `curl https://api.plotlume.com/v1/charts \\
  -H "Authorization: Bearer $API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "prompt": "Show revenue growth",
    "mode": "flash",
    "data": {
      "format": "json",
      "rows": [{ "year": 2024, "revenue": 64 }, { "year": 2025, "revenue": 78 }, { "year": 2026, "revenue": 93 }]
    }
  }'`;

const responseCode = `{
  "id": "chart_01HZX",
  "status": "ready",
  "chart": {
    "version": "1",
    "type": "area",
    "title": "Revenue grew 45%",
    "description": "Annual revenue from 2024 to 2026.",
    "data": [{ "year": 2024, "revenue": 64 }, { "year": 2025, "revenue": 78 }, { "year": 2026, "revenue": 93 }],
    "xKey": "year",
    "series": [{ "key": "revenue", "label": "Revenue" }]
  },
  "card": {
    "title": "Revenue grew 45%",
    "summary": "Revenue rose from 64 to 93.",
    "findings": ["Revenue reached a new high in 2026."]
  },
  "embed_url": "https://plotlume.com/e/7xk9p2r4",
  "credits": { "charged": 1, "balance": 49 }
}`;

export function HomePage() {
  return (
    <PublicShell>
      <Seo
        title="Plotlume — AI Chart API for JSON & CSV"
        description="Turn JSON and CSV into clear charts, grounded findings, and hosted embeds with one API request."
        path="/"
      />
      <main>
        <section className="hero" id="product">
          <div className="hero-copy">
            <h1>
              Make your data <br />
              impossible to miss.
            </h1>
            <p>
              The AI chart API for JSON and CSV. Generate clear, responsive visualizations, grounded
              findings, and hosted embeds in one request.
            </p>
            <div className="hero-actions">
              <Link to="/app/api-keys" className="button primary">
                Get API key
              </Link>
              <Link to="/docs" className="button secondary">
                Read the docs
              </Link>
            </div>
          </div>
          <InsightCard
            spec={revenueSpec}
            summary={revenueInsight.summary}
            findings={revenueInsight.findings}
            compact
          />
        </section>

        <section className="workflow" aria-labelledby="workflow-title">
          <h2 id="workflow-title" className="sr-only">
            From data to insight in three steps
          </h2>
          <ol>
            <li>
              <span>1</span>
              <div>
                <h3>Send data</h3>
                <p>Send JSON or CSV to the Plotlume API.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <h3>Generate insight</h3>
                <p>AI analyzes your data and builds the best chart with grounded findings.</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <h3>Embed anywhere</h3>
                <p>Use the hosted embed URL in your app, dashboard, or docs.</p>
              </div>
            </li>
          </ol>
          <div className="code-rail" data-testid="home-api-examples">
            <div className="code-panel">
              <div className="code-tabs">
                <strong>cURL</strong>
                <span>JavaScript</span>
                <span>Python</span>
                <span>HTTP</span>
              </div>
              <pre>{requestCode}</pre>
            </div>
            <div className="code-panel">
              <div className="code-tabs">
                <strong>Response</strong>
                <span className="status">Status&nbsp; 201</span>
              </div>
              <pre data-testid="home-response-example">{responseCode}</pre>
            </div>
          </div>
        </section>

        <section className="families-section">
          <div>
            <h2>One contract. Every useful chart.</h2>
            <p>
              Plotlume chooses a clear visual form while returning a versioned chart specification
              you can inspect, store, and render.
            </p>
          </div>
          <ul className="chart-family-list">
            <li>
              <strong>Comparison</strong>
              <span>Bar · stacked bar · table</span>
            </li>
            <li>
              <strong>Change over time</strong>
              <span>Line · area · KPI</span>
            </li>
            <li>
              <strong>Distribution</strong>
              <span>Pie · donut · scatter</span>
            </li>
          </ul>
        </section>

        <section className="trust-section">
          <div>
            <h2>Data in. Insight out.</h2>
            <p>
              Your response is derived from the dataset you send. Findings stay grounded in visible
              values and chart specs reject arbitrary executable code.
            </p>
          </div>
          <div className="trust-points">
            <p>
              <strong>Private by default</strong>
              <br />
              Use hosted embeds only when you choose to share them.
            </p>
            <p>
              <strong>Reliable contract</strong>
              <br />
              Nine supported chart types with validated data and theme tokens.
            </p>
          </div>
        </section>

        <section className="final-cta">
          <h2>Give your data a clearer voice.</h2>
          <p>Start with 50 trial credits. Buy more only when you need them.</p>
          <Link to="/app/playground" className="button primary">
            Open the playground
          </Link>
        </section>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
