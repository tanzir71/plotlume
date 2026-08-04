import { Link } from 'react-router-dom';

import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { publicRouteSeo } from '../seo/routes';

const landingCopy = {
  '/ai-chart-api': {
    heading: 'AI Chart API',
    title: 'AI Chart API for JSON & CSV — Plotlume',
    description:
      'Create an appropriate chart, concise summary, and grounded findings from one validated API request.',
    example:
      'Describe the decision your chart should support; Plotlume returns a versioned chart spec and embed URL.',
  },
  '/json-to-chart': {
    heading: 'JSON to chart',
    title: 'JSON to Chart API — Plotlume',
    description:
      'Send row-oriented JSON and get a clear chart spec, findings, and a hosted responsive embed.',
    example: '{ "data": [{ "month": "Jan", "revenue": 42 }] }',
  },
  '/csv-to-chart': {
    heading: 'CSV to chart',
    title: 'CSV to Chart API — Plotlume',
    description:
      'Turn a CSV dataset into an accessible visualization without building a bespoke chart pipeline.',
    example: 'month,revenue\nJan,42\nFeb,46',
  },
} as const;

export function SeoLandingPage({ path }: { path: keyof typeof landingCopy }) {
  const copy = landingCopy[path];
  const seo = publicRouteSeo(path);
  return (
    <PublicShell>
      <Seo {...seo} />
      <main className="landing-page">
        <section className="landing-hero">
          <h1>{copy.heading}</h1>
          <p>{copy.description}</p>
          <div className="hero-actions">
            <Link to="/docs" className="button primary">
              Read the docs
            </Link>
            <Link to="/app/playground" className="button secondary">
              Try the playground
            </Link>
          </div>
        </section>
        <section className="landing-example">
          <div>
            <h2>A small request. A complete response.</h2>
            <p>
              Flash is quick and credit-efficient. Pro spends more time on ambiguous or
              presentation-critical datasets.
            </p>
          </div>
          <pre>{copy.example}</pre>
        </section>
        <section className="landing-links">
          <h2>Keep going</h2>
          <p>
            <Link to="/pricing">See prepaid pricing</Link> ·{' '}
            <Link to="/docs">Explore the API and embed options</Link>
          </p>
        </section>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
