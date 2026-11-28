import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { publicRouteSeo } from '../seo/routes';
import { ActionSection } from './ActionSection';
import { AgentsSection } from './AgentsSection';
import { ChartTypes } from './ChartTypes';
import { Comparison } from './Comparison';
import { Destinations } from './Destinations';
import { FinalCta } from './FinalCta';
import { Hero } from './Hero';
import { OpenSpec } from './OpenSpec';
import { Pricing } from './Pricing';
import { Questions } from './Questions';
import { Receipts } from './Receipts';

const seo = publicRouteSeo('/');

/** The marketing home page, in the Figma section order. */
export function LandingPage() {
  return (
    <PublicShell>
      <Seo
        title={seo.title}
        description={seo.description}
        path="/"
        structuredData={seo.structuredData}
      />
      <main id="main" className="landing">
        <Hero />
        <ChartTypes />
        <Destinations />
        <Receipts />
        <ActionSection />
        <AgentsSection />
        <OpenSpec />
        <Comparison />
        <Pricing />
        <Questions />
        <FinalCta />
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
