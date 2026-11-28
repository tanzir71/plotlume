import {
  Bot,
  Check,
  GitBranch,
  Globe,
  Link2,
  LineChart,
  Lock,
  Pencil,
  Plus,
  Search,
  Terminal,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ChartsPage } from '../app/AccountPages';
import type { RuntimeConfig } from '../config/runtime';
import {
  LIBRARY_CHARTS,
  type ChartAccess,
  type ChartSource,
  type LibraryChart,
} from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { ButtonLink, Segmented } from '../design/ui';
import './library.css';

type SourceFilter = 'all' | ChartSource;

const SOURCE_ICONS: Readonly<Record<ChartSource, typeof LineChart>> = {
  Studio: LineChart,
  Action: GitBranch,
  API: Terminal,
  Agent: Bot,
};

const ACCESS_ICONS: Readonly<Record<ChartAccess, typeof Globe>> = {
  Unlisted: Link2,
  Public: Globe,
  Private: Lock,
  Draft: Pencil,
};

/** Charts in the fixture library whose title or origin contains `query` and whose source matches. */
export function filterCharts(
  charts: readonly LibraryChart[],
  source: SourceFilter,
  query: string,
): LibraryChart[] {
  const needle = query.trim().toLowerCase();
  return charts.filter(
    (chart) =>
      (source === 'all' || chart.source === source) &&
      (!needle || `${chart.title} ${chart.origin}`.toLowerCase().includes(needle)),
  );
}

/** The Charts library at /app/charts. Live mode keeps the chart history page until the library API exists. */
export function LibraryPage({ config }: { config: RuntimeConfig }) {
  if (config.previewMode === 'live') return <ChartsPage config={config} />;
  return <FixtureLibrary />;
}

function FixtureLibrary() {
  const [source, setSource] = useState<SourceFilter>('all');
  const [query, setQuery] = useState('');
  const charts = filterCharts(LIBRARY_CHARTS, source, query);
  const flagged = LIBRARY_CHARTS.find(
    (chart) => chart.findings && chart.findings.verified < chart.findings.total,
  );
  return (
    <main id="main" className="lib-page">
      <div className="lib-head">
        <h1 className="pl-h1">Charts</h1>
        <label className="lib-search">
          <Search size={15} aria-hidden="true" />
          <input
            aria-label="Search charts and data"
            placeholder="Search charts and data"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <ButtonLink to="/app/studio" icon={<Plus size={15} aria-hidden="true" />}>
          New chart
        </ButtonLink>
      </div>
      <div className="lib-filters">
        <Segmented
          label="Source"
          size="s"
          value={source}
          onChange={setSource}
          options={[
            { value: 'all', label: 'All' },
            { value: 'Studio', label: 'Studio' },
            { value: 'Action', label: 'Action' },
            { value: 'Agent', label: 'Agents' },
            { value: 'API', label: 'API' },
          ]}
        />
        <span className="pl-body-s pl-faint">Sorted by last updated</span>
      </div>
      <div className="lib-table-wrap pl-card">
        <table className="lib-table">
          <thead>
            <tr>
              <th scope="col">Chart</th>
              <th scope="col">Source</th>
              <th scope="col">Version</th>
              <th scope="col">Access</th>
              <th scope="col">Findings</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {charts.map((chart) => {
              const SourceIcon = SOURCE_ICONS[chart.source];
              const AccessIcon = ACCESS_ICONS[chart.access];
              const partial = chart.findings && chart.findings.verified < chart.findings.total;
              return (
                <tr key={chart.id}>
                  <td>
                    <Link to="/app/studio?sample=signups" className="lib-chart">
                      <ChartThumb type={chart.thumbnail} />
                      <span>
                        <strong>{chart.title}</strong>
                        <span className="pl-mono-s pl-faint">{chart.origin}</span>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <span className="lib-cell">
                      <SourceIcon size={14} aria-hidden="true" /> {chart.source}
                    </span>
                  </td>
                  <td className="pl-mono-s">v{chart.version}</td>
                  <td>
                    <span className="lib-cell">
                      <AccessIcon size={14} aria-hidden="true" /> {chart.access}
                    </span>
                  </td>
                  <td>
                    {chart.findings ? (
                      <span className="lib-cell" data-tone={partial ? 'warning' : 'positive'}>
                        {partial ? (
                          <TriangleAlert size={14} aria-hidden="true" />
                        ) : (
                          <Check size={14} aria-hidden="true" />
                        )}
                        {`${chart.findings.verified} of ${chart.findings.total}`}
                      </span>
                    ) : (
                      <span className="pl-faint">—</span>
                    )}
                  </td>
                  <td className="pl-body-s pl-muted">{chart.updated}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {charts.length === 0 ? (
          <p className="lib-empty pl-body-s pl-muted">
            No charts match. Try another source or search.
          </p>
        ) : null}
      </div>
      {flagged ? (
        <p className="lib-flag pl-body-s" role="note">
          <TriangleAlert size={14} aria-hidden="true" />
          {`“${flagged.title}” has a finding that failed its check. It is hidden from embeds until you review it.`}
          <Link to="/app/studio?state=flagged">Review</Link>
        </p>
      ) : null}
    </main>
  );
}
