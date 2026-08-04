import { Check, Copy, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { chartSpecV1Schema, type ChartSpecV1 } from '@plotlume/contracts';

import { InsightCard, type Finding } from '../components/InsightCard';
import { Seo } from '../components/Seo';
import type { RuntimeConfig } from '../config/runtime';
import { revenueInsight, revenueSpec } from '../data/fixtures';

type EmbedTheme = 'light' | 'dark' | 'system';
interface EmbedContent {
  spec: ChartSpecV1;
  summary: string;
  findings: Finding[];
  source?: string;
}

function parseTheme(value: string | null): EmbedTheme {
  return value === 'dark' || value === 'system' ? value : 'light';
}

export function EmbedPage({ config }: { config: RuntimeConfig }) {
  const { opaqueId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const [theme, setTheme] = useState<EmbedTheme>(() => parseTheme(searchParams.get('theme')));
  const [content, setContent] = useState<EmbedContent | null>(() =>
    config.previewMode === 'fixture'
      ? { spec: revenueSpec, summary: revenueInsight.summary, findings: revenueInsight.findings }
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
        const payload = (await response.json()) as Record<string, unknown>;
        const parsed = chartSpecV1Schema.safeParse(payload['chart'] ?? payload['spec']);
        if (!parsed.success) throw new Error('Invalid chart response');
        setContent({
          spec: parsed.data,
          summary: String(payload['summary'] ?? ''),
          findings: Array.isArray(payload['findings'])
            ? payload['findings'].filter(
                (item): item is Finding =>
                  typeof item === 'object' &&
                  item !== null &&
                  typeof (item as Finding).body === 'string',
              )
            : [],
        });
        setStatus('ready');
      })
      .catch((error) => {
        if ((error as Error).name !== 'AbortError') setStatus('error');
      });
    return () => controller.abort();
  }, [config.apiBaseUrl, config.previewMode, opaqueId]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };
  const nextTheme = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';

  return (
    <main className="embed-page" data-testid="embed-root" data-theme={theme}>
      <Seo
        title={content?.spec.title ?? 'Plotlume chart'}
        description={content?.spec.description ?? 'Hosted Plotlume chart'}
        path={`/e/${opaqueId}`}
        noindex
      />
      <div className="embed-toolbar">
        <span>Hosted chart</span>
        <div>
          <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            aria-label={`Use ${nextTheme} theme`}
          >
            {theme === 'dark' ? <Moon /> : <Sun />}
            {theme}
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
          summary={content.summary}
          findings={content.findings}
          {...(content.source ? { source: content.source } : {})}
        />
      ) : null}
    </main>
  );
}
