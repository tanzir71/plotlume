import { useState } from 'react';

import { InsightCard } from '../components/InsightCard';
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { exampleCreateChartResponseCode } from '../data/apiExamples';
import { docsInsight, revenueSpec } from '../data/fixtures';
import type { ThemePreference } from '../theme/ThemeProvider';
import { publicRouteSeo } from '../seo/routes';

const seo = publicRouteSeo('/docs');

const examples = {
  cURL: `curl https://api.plotlume.com/v1/charts \\
  -H "Authorization: Bearer $PLOTLUME_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"prompt":"Show revenue growth","mode":"flash","data":{"format":"json","rows":[{"year":2024,"revenue":64},{"year":2025,"revenue":78},{"year":2026,"revenue":93}]}}'`,
  TypeScript: `const response = await fetch("https://api.plotlume.com/v1/charts", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.PLOTLUME_API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    prompt: "Show revenue growth",
    mode: "flash",
    data: { format: "json", rows: [{ year: 2024, revenue: 64 }, { year: 2025, revenue: 78 }] }
  })
});
if (!response.ok) throw new Error("Plotlume request failed");
const chart = await response.json();`,
  Python: `import os
import requests

response = requests.post(
    "https://api.plotlume.com/v1/charts",
    headers={
        "Authorization": f"Bearer {os.environ['PLOTLUME_API_KEY']}",
        "Content-Type": "application/json",
    },
    json={
        "prompt": "Show revenue growth",
        "mode": "flash",
        "data": {"format": "json", "rows": [{"year": 2024, "revenue": 64}, {"year": 2025, "revenue": 78}]},
    },
)
response.raise_for_status()
chart = response.json()`,
};

const iframeCode = `<iframe
  src="https://plotlume.com/e/7xk9p2r4?theme=light"
  width="100%"
  height="560"
  loading="lazy"
  title="Revenue grew 38% as expansion accelerated"
  allow="clipboard-write"
></iframe>`;

export function DocsPage() {
  const [language, setLanguage] = useState<keyof typeof examples>('cURL');
  const [previewTheme, setPreviewTheme] = useState<ThemePreference>('light');
  return (
    <PublicShell docs>
      <Seo
        title="Docs — Plotlume AI Chart API"
        description="Create, retrieve, delete, and embed Plotlume charts."
        path="/docs"
        structuredData={seo.structuredData}
      />
      <main className="docs-page">
        <section className="docs-intro">
          <h1>Create clear charts from one API call</h1>
          <p>
            Send JSON or CSV with a plain-language prompt. Plotlume returns a validated chart
            specification, grounded findings, and an optional hosted embed.
          </p>
        </section>

        <section className="docs-preview" data-theme={previewTheme}>
          <InsightCard
            spec={revenueSpec}
            summary={docsInsight.summary}
            findings={docsInsight.findings}
            actions={
              <>
                <button type="button" onClick={() => setPreviewTheme('light')}>
                  Light preview
                </button>
                <button type="button" onClick={() => setPreviewTheme('dark')}>
                  Dark preview
                </button>
                <button type="button" onClick={() => setPreviewTheme('system')}>
                  System preview
                </button>
              </>
            }
          />
        </section>

        <section className="embed-docs" id="examples">
          <div className="embed-heading">
            <h2>Embed anywhere</h2>
            <p>Every generated chart includes a responsive, unlisted URL.</p>
          </div>
          <div className="embed-builder">
            <div className="embed-code">
              <div className="code-tabs">
                <strong>HTML</strong>
                <span>React</span>
                <span>Next.js</span>
              </div>
              <pre>{iframeCode}</pre>
            </div>
            <div className="embed-controls">
              <label>
                Theme
                <select
                  value={previewTheme}
                  onChange={(event) => setPreviewTheme(event.target.value as ThemePreference)}
                >
                  <option>light</option>
                  <option>dark</option>
                  <option>system</option>
                </select>
              </label>
              <label>
                Accent
                <select>
                  <option>Teal</option>
                </select>
              </label>
              <label>
                Height
                <input value="560" readOnly />
              </label>
            </div>
          </div>
          <div className="dark-embed-preview" data-theme="dark">
            <InsightCard
              spec={revenueSpec}
              summary={docsInsight.summary}
              findings={docsInsight.findings}
              compact
            />
          </div>
        </section>

        <section className="api-overview" id="api-reference">
          <div>
            <h2>API overview</h2>
            <p>
              Use bearer authentication for private chart routes. Public embed responses expose only
              the chart content intended for sharing.
            </p>
          </div>
          <dl>
            <div>
              <dt>POST /v1/charts</dt>
              <dd>Create a chart and findings.</dd>
            </div>
            <div>
              <dt>GET /v1/charts/:id</dt>
              <dd>Retrieve a chart you own.</dd>
            </div>
            <div>
              <dt>DELETE /v1/charts/:id</dt>
              <dd>Delete a saved chart.</dd>
            </div>
            <div>
              <dt>GET /v1/usage</dt>
              <dd>Read credit balance and recent use.</dd>
            </div>
          </dl>
        </section>

        <section className="request-examples">
          <div className="code-tabs" role="tablist">
            {(Object.keys(examples) as Array<keyof typeof examples>).map((item) => (
              <button
                key={item}
                role="tab"
                aria-selected={language === item}
                onClick={() => setLanguage(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <pre data-testid="request-example">{examples[language]}</pre>
          <div className="response-errors">
            <h2>Responses and errors</h2>
            <pre data-testid="docs-response-example">{exampleCreateChartResponseCode}</pre>
            <p>
              Validation errors use a stable code and safe message. Authentication and quota errors
              never include secrets.
            </p>
          </div>
        </section>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
