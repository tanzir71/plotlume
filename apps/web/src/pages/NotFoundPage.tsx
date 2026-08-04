import { Link } from 'react-router-dom';

import { PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';

export function NotFoundPage() {
  return (
    <PublicShell>
      <Seo
        title="Page not found — Plotlume"
        description="This Plotlume page could not be found."
        path="/404"
        noindex
      />
      <main className="not-found">
        <span>404</span>
        <h1>Page not found</h1>
        <p>The page may have moved, or the address may be incomplete.</p>
        <Link to="/" className="button primary">
          Back home
        </Link>
      </main>
    </PublicShell>
  );
}
