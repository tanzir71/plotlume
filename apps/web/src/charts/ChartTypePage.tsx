import {
  CHART_CATALOG,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
  type ChartTypeV2,
} from '@plotlume/contracts/chart-catalog';
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { toCanonicalJson } from '@plotlume/render';
import { ArrowRight, Check, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { PortableChart } from '../components/PortableChart';
import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { ButtonLink, Container, CopyButton, ToggleField } from '../design/ui';
import { NotFoundPage } from '../pages/NotFoundPage';
import { publicRouteSeo } from '../seo/routes';
import { CHART_TYPE_CONTENT, useItWhen } from './content';
import './chart-type-page.css';

export function isChartType(value: string | undefined): value is ChartTypeV2 {
  return value !== undefined && (CHART_TYPES_V2 as readonly string[]).includes(value);
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  return typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
}

/** Public page for one chart type, at /charts/:type. Unknown types render the 404 page. */
export function ChartTypePage() {
  const { type } = useParams();
  if (!isChartType(type)) return <NotFoundPage />;
  return <ChartTypeContentView type={type} />;
}

function ChartTypeContentView({ type }: { type: ChartTypeV2 }) {
  const [dark, setDark] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const info = CHART_CATALOG[type];
  const content = CHART_TYPE_CONTENT[type];
  const spec = FIXTURES_V2[type].spec;
  const seo = publicRouteSeo(`/charts/${type}`);
  const columns = Object.keys(spec.data[0] ?? {}).slice(0, 3);
  const sample = spec.data.slice(0, 2);
  const label = info.label.toLowerCase();
  return (
    <PublicShell>
      <Seo
        title={seo.title}
        description={seo.description}
        path={seo.path}
        structuredData={seo.structuredData}
      />
      <main id="main" className="ct-page">
        <Container>
          <nav className="ct-crumbs pl-mono-s" aria-label="Breadcrumb">
            <Link to="/gallery">Chart types</Link> / <span>{CHART_FAMILY_LABELS[info.family]}</span>{' '}
            / <span aria-current="page">{info.label}</span>
          </nav>
          <div className="ct-head">
            <div>
              <h1 className="pl-display-l">{info.label} chart</h1>
              <p className="pl-body-l pl-muted">{content.lead}</p>
            </div>
            <div className="ct-actions">
              <ButtonLink
                to={`/app/studio?type=${type}`}
                icon={<ArrowRight size={16} aria-hidden="true" />}
              >
                {`Make a ${label} chart`}
              </ButtonLink>
              <CopyButton text={toCanonicalJson(spec)} label="Copy spec" />
            </div>
          </div>
          <div className="ct-body">
            <figure className="ct-chart pl-card" data-theme={dark ? 'dark' : 'light'}>
              <PortableChart
                spec={spec}
                theme={dark ? 'dark' : 'light'}
                width={720}
                height={440}
                idPrefix={`type-${type}`}
              />
              {showTable ? (
                <div className="ct-table-wrap">
                  <table className="ct-table">
                    <caption className="sr-only">{`${spec.title}: data`}</caption>
                    <thead>
                      <tr>
                        {Object.keys(spec.data[0] ?? {}).map((key) => (
                          <th key={key} scope="col">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {spec.data.slice(0, 12).map((row, i) => (
                        <tr key={i}>
                          {Object.keys(spec.data[0] ?? {}).map((key) => (
                            <td key={key}>{formatCell(row[key])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              <figcaption className="ct-chart-foot">
                <ToggleField label="Data table" checked={showTable} onChange={setShowTable} />
                <ToggleField label="Dark mode" checked={dark} onChange={setDark} />
                <span className="pl-mono-s pl-faint">Rendered by @plotlume/render</span>
              </figcaption>
            </figure>
            <aside className="ct-guide">
              <h2 className="pl-h4">Use it when</h2>
              <ul className="ct-list">
                {useItWhen(type).map((line) => (
                  <li key={line}>
                    <Check size={14} aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
              <h2 className="pl-h4">Pick something else when</h2>
              <ul className="ct-list is-avoid">
                {content.avoid.map((item) => (
                  <li key={item.type}>
                    <X size={14} aria-hidden="true" />
                    <Link to={`/charts/${item.type}`}>{item.text}</Link>
                  </li>
                ))}
              </ul>
              <h2 className="pl-h4">Data shape</h2>
              <table className="ct-shape">
                <thead>
                  <tr>
                    {columns.map((key) => (
                      <th key={key} scope="col">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sample.map((row, i) => (
                    <tr key={i}>
                      {columns.map((key) => (
                        <td key={key}>{formatCell(row[key])}</td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    {columns.map((key) => (
                      <td key={key}>…</td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <p className="pl-body-s pl-muted">
                Column names are yours. Plotlume maps them to the chart when it reads your data.
              </p>
            </aside>
          </div>
        </Container>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
