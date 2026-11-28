import { ArrowRight } from 'lucide-react';

import { ButtonLink, Container } from '../design/ui';
import './final-cta.css';

/** Closing call to action above the footer. */
export function FinalCta() {
  return (
    <section className="lp-final-cta" aria-labelledby="final-cta-title">
      <Container className="lp-final-cta-inner">
        <h2 id="final-cta-title" className="pl-display-l">
          Your next chart
          <br />
          is one commit away.
        </h2>
        <div className="lp-final-cta-actions">
          <ButtonLink to="/app/studio" icon={<ArrowRight size={16} aria-hidden="true" />}>
            Open the studio
          </ButtonLink>
          <ButtonLink to="/docs" variant="secondary">
            Read the docs
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
