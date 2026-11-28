import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { Pricing } from '../landing/Pricing';
import { Questions } from '../landing/Questions';
import { publicRouteSeo } from '../seo/routes';

const seo = publicRouteSeo('/pricing');

/** The pricing page: the landing pricing section with a level-one heading, then the questions. */
export function PricingPage() {
  return (
    <PublicShell>
      <Seo
        title={seo.title}
        description={seo.description}
        path="/pricing"
        structuredData={seo.structuredData}
      />
      <main id="main" className="pricing-page-v2">
        <Pricing headingLevel={1} />
        <Questions />
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
