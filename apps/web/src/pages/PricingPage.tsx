import { Link } from 'react-router-dom';

import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { publicRouteSeo } from '../seo/routes';

const seo = publicRouteSeo('/pricing');

const packs = [
  { name: 'Starter', price: '$9', credits: '1,000 credits' },
  { name: 'Growth', price: '$29', credits: '4,000 credits' },
  { name: 'Scale', price: '$79', credits: '12,000 credits' },
];

export function PricingPage() {
  return (
    <PublicShell>
      <Seo
        title="Pricing — Plotlume"
        description="Simple prepaid Plotlume credits with no subscription."
        path="/pricing"
        structuredData={seo.structuredData}
      />
      <main className="pricing-page">
        <section className="pricing-hero">
          <h1>Pay for charts, not another subscription.</h1>
          <p>
            Every account starts with <strong>50 free trial credits</strong>. Add a prepaid pack
            when you are ready.
          </p>
        </section>
        <section className="price-grid" aria-label="Prepaid credit packs">
          {packs.map((pack) => (
            <article key={pack.name}>
              <h2>{pack.name}</h2>
              <strong className="price">{pack.price}</strong>
              <p>{pack.credits}</p>
              <Link to="/app/billing" className="button secondary">
                Buy credits
              </Link>
            </article>
          ))}
        </section>
        <section className="credit-explainer">
          <h2>Choose speed or deeper reasoning per request.</h2>
          <div>
            <p>
              <strong>Flash</strong>
              <br />
              Uses fewer credits for straightforward analysis and previews.
            </p>
            <p>
              <strong>Pro</strong>
              <br />
              Uses more credits for complex datasets and richer reasoning.
            </p>
          </div>
          <p>Credits are prepaid. There are no recurring plans or invented savings claims.</p>
        </section>
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
