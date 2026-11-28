import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  type ChartFamily,
} from '@plotlume/contracts/chart-catalog';
import { FIXTURE_LIST_V2 } from '@plotlume/contracts/fixtures-v2';
import { toEmbedSnippet } from '@plotlume/render';
import { useState } from 'react';

import { PortableChart } from '../components/PortableChart';
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { useTheme } from '../theme/ThemeProvider';

/** Every chart type rendered from its fixture, filterable by family, with a copyable embed snippet. */
export function GalleryPage() {
  const { resolvedTheme } = useTheme();
  const [family, setFamily] = useState<ChartFamily | 'all'>('all');
  const [copied, setCopied] = useState<string | null>(null);
  const fixtures = FIXTURE_LIST_V2.filter(
    (fixture) => family === 'all' || CHART_CATALOG[fixture.type].family === family,
  );
  const copy = async (type: string, spec: unknown) => {
    await navigator.clipboard.writeText(toEmbedSnippet(spec));
    setCopied(type);
  };
  return (
    <PublicShell>
      <main className="gallery-page">
        <section className="gallery-intro">
          <h1>{FIXTURE_LIST_V2.length} chart types. One portable spec.</h1>
          <p>
            Every chart here is drawn by the Plotlume renderer from plain JSON. Copy the embed code
            to show it on any static page, including GitHub Pages.
          </p>
        </section>
        <div className="gallery-filters" role="tablist" aria-label="Chart families">
          {(['all', ...CHART_FAMILIES] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={family === id}
              onClick={() => setFamily(id)}
            >
              {id === 'all' ? 'All' : CHART_FAMILY_LABELS[id]}
            </button>
          ))}
        </div>
        <div className="gallery-grid">
          {fixtures.map((fixture) => (
            <article key={fixture.type} className="gallery-card">
              <h2>{CHART_CATALOG[fixture.type].label}</h2>
              <p>{CHART_CATALOG[fixture.type].useWhen}</p>
              <PortableChart
                spec={fixture.spec}
                theme={resolvedTheme}
                idPrefix={`gallery-${fixture.type}`}
              />
              <button
                type="button"
                className="button secondary small"
                onClick={() => void copy(fixture.type, fixture.spec)}
              >
                {copied === fixture.type ? 'Copied' : 'Copy embed code'}
              </button>
            </article>
          ))}
        </div>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
