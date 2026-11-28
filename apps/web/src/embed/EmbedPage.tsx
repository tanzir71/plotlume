import {
  chartSpecV1Schema,
  generatedCardSchema,
  themeTokensSchema,
  type ChartSpecV1,
  type ThemeTokens,
} from '@plotlume/contracts';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { renderChart, upgradeSpecV1 } from '@plotlume/render';
import { Check, ChevronDown, Download, Link2, Lock, Moon, Sun, Table2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { PortableChart } from '../components/PortableChart';
import { Seo } from '../components/Seo';
import type { RuntimeConfig } from '../config/runtime';
import { revenueInsight, revenueSpec } from '../data/fixtures';
import { useTheme, type ThemePreference } from '../theme/ThemeProvider';
import { themeTokenStyle } from '../theme/themeTokens';
import './embed-page.css';

interface EmbedContent {
  spec: ChartSpecV1;
  card: { title: string; summary: string; findings: string[] };
  returnedTheme: ThemeTokens | null;
}

function queryTheme(value: string | null): ThemePreference | null {
  return value === 'light' || value === 'dark' || value === 'system' ? value : null;
}

function parseEmbedPayload(value: unknown): EmbedContent {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('Invalid embed response');
  const payload = value as Record<string, unknown>;
  const chart = chartSpecV1Schema.safeParse(payload['chart']);
  const card = generatedCardSchema.safeParse(payload['card']);
  const theme = payload['theme'] === null ? null : themeTokensSchema.safeParse(payload['theme']);
  if (!chart.success || !card.success || (theme !== null && !theme.success))
    throw new Error('Invalid embed response');
  return {
    spec: chart.data,
    card: card.data,
    returnedTheme: theme === null ? null : theme.data,
  };
}

export function EmbedPage({ config }: { config: RuntimeConfig }) {
  const { opaqueId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { theme: productTheme } = useTheme();
  const [themeOverride, setThemeOverride] = useState<ThemePreference | null>(() =>
    queryTheme(searchParams.get('theme')),
  );
  const [content, setContent] = useState<EmbedContent | null>(() =>
    config.previewMode === 'fixture'
      ? {
          spec: revenueSpec,
          card: {
            title: revenueSpec.title,
            summary: revenueInsight.summary,
            findings: revenueInsight.findings.map((finding) => finding.body),
          },
          returnedTheme: null,
        }
      : null,
  );
  const [status, setStatus] = useState<'loading' | 'ready' | 'not-found' | 'error'>(() =>
    config.previewMode === 'fixture' ? 'ready' : 'loading',
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (config.previewMode !== 'live' || !config.apiBaseUrl) return;
    const controller = new AbortController();
    setStatus('loading');
    fetch(`${config.apiBaseUrl}/v1/public/charts/${encodeURIComponent(opaqueId)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 404) {
          setStatus('not-found');
          return;
        }
        if (!response.ok) throw new Error('Embed unavailable');
        setContent(parseEmbedPayload(await response.json()));
        setStatus('ready');
      })
      .catch((error) => {
        if ((error as Error).name !== 'AbortError') setStatus('error');
      });
    return () => controller.abort();
  }, [config.apiBaseUrl, config.previewMode, opaqueId]);

  const effectiveTheme: ThemePreference =
    themeOverride ?? content?.returnedTheme?.mode ?? productTheme;
  const nextTheme: ThemePreference =
    effectiveTheme === 'light' ? 'dark' : effectiveTheme === 'dark' ? 'system' : 'light';
  const chartTheme = resolveMode(effectiveTheme);
  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };

  return (
    <main className="embed-page em-page" data-testid="embed-root" data-theme={effectiveTheme}>
      <Seo
        title={content?.card.title ?? 'Plotlume chart'}
        description={content?.spec.description ?? 'Hosted Plotlume chart'}
        path={`/e/${opaqueId}`}
        noindex
      />
      {status === 'loading' ? (
        <div className="em-card em-skeleton" role="status">
          <span className="sr-only">Loading chart…</span>
          <span className="em-skeleton-line" aria-hidden="true" />
          <span className="em-skeleton-line is-short" aria-hidden="true" />
          <span className="em-skeleton-plot" aria-hidden="true" />
        </div>
      ) : null}
      {status === 'not-found' ? (
        <div className="em-card em-state">
          <Lock size={18} aria-hidden="true" />
          <h1 className="pl-h4">Chart not found</h1>
          <p className="pl-body-s pl-muted">
            It may have been removed by its owner. Removed charts take their data with them.
          </p>
          <a className="em-credit pl-mono-s" href="https://plotlume.com">
            Plotlume
          </a>
        </div>
      ) : null}
      {status === 'error' ? (
        <div className="em-card em-state">
          <h1 className="pl-h4">Chart unavailable</h1>
          <p className="pl-body-s pl-muted">Try again in a moment.</p>
        </div>
      ) : null}
      {status === 'ready' && content ? (
        <EmbedCard
          content={content}
          chartTheme={chartTheme}
          themeLabel={`Use ${nextTheme} theme`}
          onTheme={() => setThemeOverride(nextTheme)}
          copied={copied}
          onCopy={() => void copyLink()}
        />
      ) : null}
    </main>
  );
}

function resolveMode(theme: ThemePreference): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function EmbedCard({
  content,
  chartTheme,
  themeLabel,
  onTheme,
  copied,
  onCopy,
}: {
  content: EmbedContent;
  chartTheme: 'light' | 'dark';
  themeLabel: string;
  onTheme: () => void;
  copied: boolean;
  onCopy: () => void;
}) {
  const [showData, setShowData] = useState(false);
  const spec: ChartSpecV2 = {
    ...upgradeSpecV1(content.spec),
    ...(content.returnedTheme ? { theme: content.returnedTheme } : {}),
  };
  const columns = Object.keys(spec.data[0] ?? {});
  const downloadSvg = () => {
    const svg = renderChart(spec, { width: 960, height: 540, theme: chartTheme }).svg;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chart.svg';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };
  return (
    <article
      className="em-card"
      data-theme={chartTheme}
      style={themeTokenStyle(content.returnedTheme)}
    >
      <header className="em-head">
        <div>
          <h1 className="pl-h4">{content.card.title}</h1>
          <p className="pl-body-s pl-muted">{content.card.summary}</p>
        </div>
        <div className="em-tools">
          <button type="button" className="pl-icon-btn" onClick={onTheme} aria-label={themeLabel}>
            {chartTheme === 'dark' ? (
              <Moon size={15} aria-hidden="true" />
            ) : (
              <Sun size={15} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="pl-icon-btn"
            onClick={onCopy}
            aria-label={copied ? 'Copied' : 'Copy link'}
          >
            {copied ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Link2 size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>
      <PortableChart
        spec={spec}
        theme={chartTheme}
        width={760}
        height={380}
        chrome="plot"
        idPrefix="embed"
      />
      {showData ? (
        <div className="em-data">
          <table>
            <caption className="sr-only">{`${content.card.title}: data`}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {spec.data.map((row, i) => (
                <tr key={i}>
                  {columns.map((column) => (
                    <td key={column}>{String(row[column] ?? '—')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <footer className="em-foot">
        <details className="em-findings">
          <summary>
            <Check size={14} aria-hidden="true" />
            {`${content.card.findings.length} verified finding${content.card.findings.length === 1 ? '' : 's'}`}
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <ol>
            {content.card.findings.map((finding) => (
              <li key={finding} className="pl-body-s">
                {finding}
              </li>
            ))}
          </ol>
        </details>
        <div className="em-foot-tools">
          <button
            type="button"
            aria-pressed={showData}
            onClick={() => setShowData((value) => !value)}
          >
            <Table2 size={14} aria-hidden="true" /> Data
          </button>
          <button type="button" onClick={downloadSvg}>
            <Download size={14} aria-hidden="true" /> SVG
          </button>
          <a
            className="em-credit pl-mono-s"
            href="https://plotlume.com"
            target="_blank"
            rel="noreferrer"
          >
            Plotlume
          </a>
        </div>
      </footer>
    </article>
  );
}
