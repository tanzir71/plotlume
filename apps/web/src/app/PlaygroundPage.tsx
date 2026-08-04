import type { CreateChartResponse, Mode } from '@plotlume/contracts';
import { Check, Code2, Copy, MoreHorizontal, Sparkles } from 'lucide-react';
import { useState } from 'react';

import { createChart, parseChartInput, sanitizeApiError } from '../api/client';
import { appendChartHistory } from '../api/history';
import { InsightCard, type Finding } from '../components/InsightCard';
import type { RuntimeConfig } from '../config/runtime';
import { fixtureCsv, fixtureJson, playgroundInsight, playgroundSpec } from '../data/fixtures';

type DataFormat = 'json' | 'csv';
type ResultTab = 'spec' | 'embed' | 'response';

interface PlaygroundResult {
  response: CreateChartResponse;
  findings: Finding[];
}

const fixtureResponse: CreateChartResponse = {
  id: 'chart_fixture_q2',
  status: 'ready',
  chart: playgroundSpec,
  card: {
    title: playgroundSpec.title,
    summary: playgroundInsight.summary,
    findings: playgroundInsight.findings.map((finding) => finding.body),
  },
  embed_url: 'https://plotlume.com/e/fixture-revenue',
  credits: { charged: 0, balance: 48 },
};

const fixtureResult: PlaygroundResult = {
  response: fixtureResponse,
  findings: playgroundInsight.findings,
};

function embedCode(url: string): string {
  return `<iframe src="${url}" width="100%" height="560" loading="lazy"></iframe>`;
}

export function PlaygroundPage({ config }: { config: RuntimeConfig }) {
  const [model, setModel] = useState<Mode>('flash');
  const [format, setFormat] = useState<DataFormat>('json');
  const [prompt, setPrompt] = useState(
    'Show monthly revenue and highlight the strongest growth period.',
  );
  const [data, setData] = useState({ json: fixtureJson, csv: fixtureCsv });
  const [resultTab, setResultTab] = useState<ResultTab>('spec');
  const [result, setResult] = useState<PlaygroundResult | null>(() =>
    config.previewMode === 'fixture' ? fixtureResult : null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem('plotlume-api-key') ?? '');
  const [rememberSession, setRememberSession] = useState(false);

  const generate = async () => {
    if (!prompt.trim()) {
      setError('Add a prompt before generating a chart.');
      setResult(null);
      return;
    }
    if (!data[format].trim()) {
      setError('Add JSON or CSV data before generating a chart.');
      setResult(null);
      return;
    }
    if (config.previewMode === 'live' && !config.apiBaseUrl) {
      setError('The live API is not configured for this deployment.');
      setResult(null);
      return;
    }
    if (config.previewMode === 'live' && !apiKey.trim()) {
      setError('Add an API key or keep one for this browser session.');
      setResult(null);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (config.previewMode === 'live') {
        const request = {
          prompt: prompt.trim(),
          mode: model,
          data: parseChartInput(format, data[format]),
        };
        const response = await createChart(
          { apiBaseUrl: config.apiBaseUrl!, apiKey: apiKey.trim() },
          request,
        );
        if (rememberSession) sessionStorage.setItem('plotlume-api-key', apiKey.trim());
        appendChartHistory(response, model);
        setResult({
          response,
          findings: response.card.findings.map((body) => ({ body })),
        });
      } else {
        setResult(fixtureResult);
      }
    } catch (caught) {
      setResult(null);
      setError(
        caught instanceof Error && caught.message.startsWith('JSON data')
          ? caught.message
          : sanitizeApiError(caught),
      );
    } finally {
      setLoading(false);
    }
  };

  const copySpec = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(JSON.stringify(result.response.chart, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const resultCode = !result
    ? ''
    : resultTab === 'spec'
      ? JSON.stringify(result.response.chart, null, 2)
      : resultTab === 'embed'
        ? embedCode(result.response.embed_url)
        : JSON.stringify(result.response, null, 2);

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
        {result ? (
          <>
            <InsightCard
              spec={result.response.chart}
              title={result.response.card.title}
              summary={result.response.card.summary}
              findings={result.findings}
              actions={
                <>
                  <button type="button" onClick={copySpec}>
                    {copied ? <Check /> : <Copy />}
                    {copied ? 'Copied' : 'Copy spec'}
                  </button>
                  <a href={result.response.embed_url} target="_blank" rel="noreferrer">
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
