import {
  chartSpecV1Schema,
  generatedCardSchema,
  themeTokensSchema,
  type ChartSpecV1,
  type ThemeTokens,
} from '@plotlume/contracts';
import { Check, Copy, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { InsightCard } from '../components/InsightCard';
import { Seo } from '../components/Seo';
import type { RuntimeConfig } from '../config/runtime';
import { revenueInsight, revenueSpec } from '../data/fixtures';
import { useTheme, type ThemePreference } from '../theme/ThemeProvider';
import { themeTokenStyle } from '../theme/themeTokens';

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
  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };

  return (
    <main
      className="embed-page"
      data-testid="embed-root"
      data-theme={effectiveTheme}
      style={themeTokenStyle(content?.returnedTheme)}
    >
      <Seo
        title={content?.card.title ?? 'Plotlume chart'}
        description={content?.spec.description ?? 'Hosted Plotlume chart'}
        path={`/e/${opaqueId}`}
        noindex
      />
      <div className="embed-toolbar">
        <span>Hosted chart</span>
        <div>
          <button
            type="button"
            onClick={() => setThemeOverride(nextTheme)}
            aria-label={`Use ${nextTheme} theme`}
          >
            {effectiveTheme === 'dark' ? <Moon /> : <Sun />}
            {effectiveTheme}
          </button>
          <button type="button" onClick={copyLink}>
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </div>
      {status === 'loading' ? (
        <div className="embed-state" role="status">
          Loading chart…
        </div>
      ) : null}
      {status === 'not-found' ? (
        <div className="embed-state">
          <h1>Chart not found</h1>
          <p>This embed may have expired or been removed.</p>
        </div>
      ) : null}
      {status === 'error' ? (
        <div className="embed-state">
          <h1>Chart unavailable</h1>
          <p>Try again in a moment.</p>
        </div>
      ) : null}
      {status === 'ready' && content ? (
        <InsightCard
          spec={content.spec}
          title={content.card.title}
          summary={content.card.summary}
          findings={content.card.findings.map((body) => ({ body }))}
          theme={content.returnedTheme}
        />
      ) : null}
    </main>
  );
}
