import { CodeBlock, Container, Tag } from '../design/ui';
import './open-spec.css';

export const SPEC_EXCERPT = `{
  "version": "2",
  "type": "area",
  "title": "Weekly signups crossed 1,100 after the v2 launch",
  "description": "Jan 5 – Jun 29, 2026 · 26 rows from data/signups.csv",
  "encoding": { "x": "week_of", "series": [{ "key": "signups", "label": "Signups" }] },
  "axis": { "y": { "min": 0 } },
  "annotations": [{ "x": "2026-04-06", "label": "v2 launch · 1,084" }],
  "references": [{ "axis": "y", "value": 1200, "label": "Goal 1,200" }],
  "data": [{ "week_of": "2026-01-05", "signups": 412 }, …]
}`;

export const PACKAGES = [
  { name: '@plotlume/contracts', text: 'Zod schemas, JSON Schema and the 46-type catalog' },
  { name: '@plotlume/render', text: 'Spec to SVG, HTML, Mermaid and canonical JSON' },
  { name: '@plotlume/embed', text: '<plotlume-chart> web component for any page' },
  { name: '@plotlume/sdk', text: 'Typed client to create, edit and export charts' },
] as const;

/** "Open spec. Nothing to escape from.": a real spec file next to the MIT packages that render it. */
export function OpenSpec() {
  return (
    <section className="lp-open-spec" aria-labelledby="open-spec-title">
      <Container>
        <h2 id="open-spec-title" className="pl-display-m lp-open-spec-title">
          Open spec.
          <br />
          Nothing to escape from.
        </h2>
        <div className="lp-open-spec-grid">
          <CodeBlock filename="charts/signups.plot.json" language="json" code={SPEC_EXCERPT} />
          <div>
            <ul className="lp-open-spec-packages">
              {PACKAGES.map((pkg) => (
                <li key={pkg.name}>
                  <span className="pl-mono-s">{pkg.name}</span>
                  <Tag>MIT</Tag>
                  <span className="pl-body-s pl-muted">{pkg.text}</span>
                </li>
              ))}
            </ul>
            <p className="pl-body-m pl-muted lp-open-spec-note">
              If Plotlume shut down tomorrow, every chart you exported would keep rendering. The AI
              is what you pay for. The charts are yours.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
