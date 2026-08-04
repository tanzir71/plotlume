import { Check, Code2, Copy, MoreHorizontal, Sparkles } from 'lucide-react';
import { useState } from 'react';

import { createChart, sanitizeApiError } from '../api/client';
import { useAuthToken } from '../auth/token';
import { InsightCard } from '../components/InsightCard';
import type { RuntimeConfig } from '../config/runtime';
import { fixtureCsv, fixtureJson, playgroundInsight, playgroundSpec } from '../data/fixtures';

type Model = 'flash' | 'pro';
type DataFormat = 'json' | 'csv';
type ResultTab = 'spec' | 'embed' | 'response';

const embedCode = `<iframe src="https://plotlume.com/e/fixture-revenue" width="100%" height="560" loading="lazy"></iframe>`;
const responseCode = JSON.stringify(
  {
    id: 'chart_fixture_q2',
    status: 'ready',
    embed_url: 'https://plotlume.com/e/fixture-revenue',
    chart: playgroundSpec,
  },
  null,
  2,
);

export function PlaygroundPage({ config }: { config: RuntimeConfig }) {
  const getToken = useAuthToken();
  const [model, setModel] = useState<Model>('flash');
  const [format, setFormat] = useState<DataFormat>('json');
  const [prompt, setPrompt] = useState(
    'Show monthly revenue and highlight the strongest growth period.',
  );
  const [data, setData] = useState({ json: fixtureJson, csv: fixtureCsv });
  const [resultTab, setResultTab] = useState<ResultTab>('spec');
  const [generated, setGenerated] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem('plotlume-api-key') ?? '');
  const [rememberSession, setRememberSession] = useState(false);

  const generate = async () => {
    if (!prompt.trim()) {
      setError('Add a prompt before generating a chart.');
      setGenerated(false);
      return;
    }
    if (!data[format].trim()) {
      setError('Add JSON or CSV data before generating a chart.');
      setGenerated(false);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (config.previewMode === 'live' && config.apiBaseUrl) {
        if (rememberSession && apiKey) sessionStorage.setItem('plotlume-api-key', apiKey);
        const token = await getToken();
        await createChart(
          { apiBaseUrl: config.apiBaseUrl, apiKey, token },
          { prompt, data: data[format], format, model },
        );
      }
      setGenerated(true);
    } catch (caught) {
      setGenerated(false);
      setError(sanitizeApiError(caught));
    } finally {
      setLoading(false);
    }
  };

  const copySpec = async () => {
    await navigator.clipboard.writeText(JSON.stringify(playgroundSpec, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const resultCode =
    resultTab === 'spec'
      ? JSON.stringify(playgroundSpec, null, 2)
      : resultTab === 'embed'
        ? embedCode
        : responseCode;

  return (
    <main className="playground-page">
      <section className="playground-form">
        <h1>Create a chart</h1>
        <div className="segmented model-control" aria-label="Model">
          <button type="button" aria-pressed={model === 'flash'} onClick={() => setModel('flash')}>
            Flash
          </button>
          <button type="button" aria-pressed={model === 'pro'} onClick={() => setModel('pro')}>
            Pro
          </button>
        </div>
        <label className="field-label" htmlFor="prompt">
          Prompt
        </label>
        <div className="textarea-wrap">
          <textarea
            id="prompt"
            value={prompt}
            maxLength={500}
            onChange={(event) => setPrompt(event.target.value)}
          />
          <span>{prompt.length} / 500</span>
        </div>
        <div className="data-heading">
          <span>Data</span>
          <div className="segmented">
            <button
              type="button"
              aria-pressed={format === 'json'}
              onClick={() => setFormat('json')}
            >
              JSON
            </button>
            <button type="button" aria-pressed={format === 'csv'} onClick={() => setFormat('csv')}>
              CSV
            </button>
          </div>
        </div>
        <textarea
          className="code-input"
          aria-label="Chart data"
          value={data[format]}
          onChange={(event) => setData((current) => ({ ...current, [format]: event.target.value }))}
          spellCheck={false}
        />
        <p className="data-meta">
          6 rows&nbsp;&nbsp;·&nbsp;&nbsp;2 columns&nbsp;&nbsp;·&nbsp;&nbsp;312 B
        </p>
        {config.previewMode === 'live' ? (
          <div className="live-key">
            <label>
              Once-visible API key
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                autoComplete="off"
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(event) => setRememberSession(event.target.checked)}
              />{' '}
              Keep only for this browser session
            </label>
          </div>
        ) : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="button primary generate-button" onClick={generate} disabled={loading}>
          <Sparkles />
          {loading ? 'Generating…' : 'Generate chart'}
        </button>
        {config.previewMode === 'fixture' ? (
          <p className="fixture-note">Generated locally — no credits used.</p>
        ) : null}
      </section>

      <section className="playground-result" aria-live="polite">
        {generated ? (
          <>
            <InsightCard
              spec={playgroundSpec}
              summary={playgroundInsight.summary}
              findings={playgroundInsight.findings}
              actions={
                <>
                  <button type="button" onClick={copySpec}>
                    {copied ? <Check /> : <Copy />}
                    {copied ? 'Copied' : 'Copy spec'}
                  </button>
                  <a href="/e/fixture-revenue" target="_blank" rel="noreferrer">
                    <Code2 />
                    Open embed
                  </a>
                  <button className="icon-button" aria-label="More actions">
                    <MoreHorizontal />
                  </button>
                </>
              }
            />
            <div className="result-code-panel">
              <div className="result-tabs" role="tablist">
                <button
                  role="tab"
                  aria-selected={resultTab === 'spec'}
                  onClick={() => setResultTab('spec')}
                >
                  Chart spec
                </button>
                <button
                  role="tab"
                  aria-selected={resultTab === 'embed'}
                  onClick={() => setResultTab('embed')}
                >
                  Embed
                </button>
                <button
                  role="tab"
                  aria-selected={resultTab === 'response'}
                  onClick={() => setResultTab('response')}
                >
                  Response
                </button>
              </div>
              <pre data-testid="result-code">{resultCode}</pre>
            </div>
          </>
        ) : (
          <div className="result-empty">
            <Sparkles />
            <h2>Your chart will appear here</h2>
            <p>Fix the input on the left, then generate again.</p>
          </div>
        )}
      </section>
    </main>
  );
}
