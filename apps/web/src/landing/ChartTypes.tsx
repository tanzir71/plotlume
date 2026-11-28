import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
} from '@plotlume/contracts/chart-catalog';
import { resolvePalette } from '@plotlume/contracts/palette';
import { ArrowRight, FileSpreadsheet, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PortableChart } from '../components/PortableChart';
import { STATE_ROWS, STATE_SPEC } from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { CheckItem, CheckList, Container, SectionHeading } from '../design/ui';
import { useTheme } from '../theme/ThemeProvider';
import { FAMILY_BLURBS } from './families';
import './chart-types.css';

const ALTERNATIVES = [
  {
    type: 'choropleth',
    label: 'Choropleth',
    why: 'True geography, when shape matters more than size',
  },
  { type: 'bar', label: 'Bar', why: 'Ranked list of all 51, best for exact comparisons' },
  {
    type: 'symbol-map',
    label: 'Symbol map',
    why: 'Total signups as circle size instead of a rate',
  },
] as const;

const INCLUDES = [
  'Annotations',
  'Reference lines',
  'Light and dark',
  'Screen-reader data table',
  'SVG, HTML, JSON and Mermaid export',
  'Your brand theme',
];

/** Five equal steps between the smallest and largest rate, matching the renderer's sequential scale. */
function legendSteps(): string[] {
  const values = STATE_ROWS.map((row) => row['rate'] as number);
  const min = Math.min(...values);
  const step = (Math.max(...values) - min) / 5;
  return [0, 1, 2, 3, 4].map((i) =>
    i === 0
      ? `Under ${Math.round(min + step)}`
      : i === 4
        ? `${Math.round(min + step * 4)}+`
        : `${Math.round(min + step * i)}–${Math.round(min + step * (i + 1))}`,
  );
}

/** "46 chart types. Picked for your data.": a recommendation demo and the full family grid. */
export function ChartTypes() {
  const { resolvedTheme } = useTheme();
  const palette = resolvePalette(resolvedTheme);
  return (
    <section className="lp-chart-types" id="product" aria-labelledby="chart-types-title">
      <Container>
        <SectionHeading
          id="chart-types-title"
          title={'46 chart types.\nPicked for your data.'}
          lead="Describe what you want to see. Plotlume reads your columns, recommends the chart that fits, and tells you why. Every type shares one spec, so switching costs nothing."
        />
        <div className="lp-recommend">
          <div className="lp-recommend-demo pl-card">
            <div className="lp-recommend-ask">
              <span>
                <MessageSquare size={14} aria-hidden="true" /> “Where do our signups come from?”
              </span>
              <span className="pl-mono-s pl-faint">
                <FileSpreadsheet size={13} aria-hidden="true" /> signups_by_state.csv · 51 rows
              </span>
            </div>
            <div className="lp-recommend-chart">
              <h3 className="pl-h3">{STATE_SPEC.title}</h3>
              <p className="pl-body-s pl-muted">{STATE_SPEC.description}</p>
              <PortableChart
                spec={STATE_SPEC}
                theme={resolvedTheme}
                width={720}
                height={440}
                chrome="plot"
                idPrefix="recommend"
              />
              <ul className="lp-recommend-legend" aria-label="Legend">
                {legendSteps().map((label, i) => (
                  <li key={label}>
                    <span style={{ background: palette.sequential[i] }} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="lp-recommend-why">
            <h3 className="pl-h4">Why a tile grid map</h3>
            <CheckList>
              <CheckItem>Your data has a column of US state codes.</CheckItem>
              <CheckItem>
                Every state gets the same space, so Rhode Island reads as clearly as Texas.
              </CheckItem>
              <CheckItem>
                One measure per state fits a five-step scale that stays readable for colour-blind
                readers.
              </CheckItem>
            </CheckList>
            <p className="pl-body-s pl-muted lp-recommend-also">
              Also fits this data · switch for free
            </p>
            <ul className="lp-recommend-alternatives">
              {ALTERNATIVES.map((alt) => (
                <li key={alt.type}>
                  <Link to={`/charts/${alt.type}`} className="pl-card">
                    <ChartThumb type={alt.type} />
                    <span>
                      <strong>{alt.label}</strong>
                      <span className="pl-body-s pl-muted">{alt.why}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lp-families-head">
          <h3 className="pl-h2">Every type, one spec</h3>
          <Link to="/gallery" className="lp-families-link">
            Open the gallery <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="lp-families">
          {CHART_FAMILIES.map((family) => {
            const types = CHART_TYPES_V2.filter((type) => CHART_CATALOG[type].family === family);
            return (
              <section key={family} className="lp-family" aria-label={CHART_FAMILY_LABELS[family]}>
                <header>
                  <h4 className="pl-label-m">
                    {CHART_FAMILY_LABELS[family]}{' '}
                    <span className="pl-mono-s pl-faint">{types.length}</span>
                  </h4>
                  <span className="pl-body-s pl-faint">{FAMILY_BLURBS[family]}</span>
                </header>
                <ul>
                  {types.map((type) => (
                    <li key={type}>
                      <Link to={`/charts/${type}`}>
                        <ChartThumb type={type} />
                        <span>{CHART_CATALOG[type].label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <div className="lp-includes pl-card">
          <span className="pl-eyebrow">Every type includes</span>
          <CheckList>
            {INCLUDES.map((item) => (
              <CheckItem key={item}>{item}</CheckItem>
            ))}
          </CheckList>
        </div>
      </Container>
    </section>
  );
}
