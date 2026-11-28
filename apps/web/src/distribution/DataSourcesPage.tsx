import { FileText, Upload } from 'lucide-react';

import { LIBRARY_CHARTS } from '../design/samples';
import { ButtonLink, Tag } from '../design/ui';
import './data-sources.css';

export interface DataSource {
  readonly path: string;
  readonly kind: 'Upload' | 'Repository' | 'API';
  readonly charts: readonly string[];
}

/** Data sources derived from where the library's charts came from, one row per distinct origin. */
export function dataSources(): DataSource[] {
  const byPath = new Map<string, DataSource>();
  for (const chart of LIBRARY_CHARTS) {
    const path = chart.origin;
    const kind: DataSource['kind'] = path.startsWith('POST')
      ? 'API'
      : path.includes(' · ')
        ? 'Repository'
        : 'Upload';
    const existing = byPath.get(path);
    byPath.set(path, { path, kind, charts: [...(existing?.charts ?? []), chart.title] });
  }
  return [...byPath.values()];
}

/** Data sources at /app/data: where each chart's rows come from. Raw rows are not stored, so this lists origins only. */
export function DataSourcesPage() {
  const sources = dataSources();
  return (
    <main id="main" className="ds-page">
      <div className="ds-head">
        <div>
          <p className="ds-eyebrow">
            <Tag tone="brand">Preview</Tag>
            <span className="pl-body-s pl-muted">Sample sources.</span>
          </p>
          <h1 className="pl-h1">Data sources</h1>
          <p className="pl-body-m pl-muted">
            Where each chart’s rows come from. Plotlume keeps the chart’s transformed data, never
            the raw file.
          </p>
        </div>
        <ButtonLink to="/app/studio" icon={<Upload size={15} aria-hidden="true" />}>
          Upload data
        </ButtonLink>
      </div>
      <ul className="ds-list pl-card">
        {sources.map((source) => (
          <li key={source.path}>
            <FileText size={16} aria-hidden="true" />
            <div>
              <span className="pl-mono-m">{source.path}</span>
              <span className="pl-body-s pl-muted">{source.charts.join(', ')}</span>
            </div>
            <Tag>{source.kind}</Tag>
          </li>
        ))}
      </ul>
    </main>
  );
}
