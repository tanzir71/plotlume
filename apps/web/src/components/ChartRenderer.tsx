import type { ChartSpecV1 } from '@plotlume/contracts';
import { lazy, Suspense, useId } from 'react';

const GraphicalChartRenderer = lazy(() => import('./GraphicalChartRenderer'));

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  return String(value);
}

export function ChartRenderer({ spec, compact = false }: { spec: ChartSpecV1; compact?: boolean }) {
  const accessibleId = useId().replaceAll(':', '');
  if (spec.type === 'kpi') {
    const value = spec.data.at(-1)?.[spec.valueKey];
    return (
      <section className="native-chart kpi-chart" data-testid="chart-kpi" aria-label={spec.title}>
        <span className="sr-only">{spec.description}</span>
        <strong>{formatCell(value)}</strong>
        <span>{spec.valueKey}</span>
      </section>
    );
  }

  if (spec.type === 'table') {
    const columns = Object.keys(spec.data[0] ?? {});
    return (
      <div className="native-chart table-chart" data-testid="chart-table">
        <span className="sr-only">{spec.description}</span>
        <table aria-label={spec.title}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.data.map((row, index) => (
              <tr key={index}>
                {columns.map((column) => (
                  <td key={column}>{formatCell(row[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <figure
      className={`chart-renderer ${compact ? 'is-compact' : ''}`}
      data-testid={`chart-${spec.type}`}
      aria-labelledby={`chart-title-${accessibleId}`}
      aria-describedby={`chart-description-${accessibleId}`}
    >
      <figcaption id={`chart-title-${accessibleId}`} className="sr-only">
        {spec.title}
      </figcaption>
      <p id={`chart-description-${accessibleId}`} className="sr-only">
        {spec.description}
      </p>
      <Suspense fallback={<div className="chart-loading" aria-label="Loading chart" />}>
        <GraphicalChartRenderer spec={spec} />
      </Suspense>
    </figure>
  );
}
