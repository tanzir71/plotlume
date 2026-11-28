import { MODE_CREDIT_MULTIPLIERS } from '@plotlume/contracts/billing';

import { CREDIT_PACKS } from '../design/samples';
import { ButtonLink, CheckItem, CheckList, Container } from '../design/ui';
import './pricing.css';

export const FREE_POINTS = [
  'Open-source renderer and spec',
  'SVG, HTML, JSON and Mermaid exports',
  'Embeds that never call the API',
  '50 free trial credits',
] as const;

/** "Free to render. Pay for the AI.": the free start and the prepaid credit packs sold today. */
export function Pricing({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section className="lp-pricing" id="pricing" aria-labelledby="pricing-title">
      <Container>
        <Heading id="pricing-title" className="pl-display-m lp-pricing-title">
          Free to render. Pay for the AI.
        </Heading>
        <p className="pl-body-l pl-muted lp-pricing-lead">
          Showing a chart you own never costs anything. Credits pay for generation and edits. No
          subscription.
        </p>
        <div className="lp-pricing-grid pl-card">
          <article className="lp-pricing-card">
            <h3 className="pl-label-m">Free</h3>
            <p className="lp-pricing-price">
              <span className="pl-display-m">$0</span>{' '}
              <span className="pl-body-s pl-faint">forever</span>
            </p>
            <p className="pl-body-s pl-muted">For READMEs, docs and side projects.</p>
            <CheckList>
              {FREE_POINTS.map((point) => (
                <CheckItem key={point}>{point}</CheckItem>
              ))}
            </CheckList>
            <ButtonLink to="/app/studio" variant="secondary">
              Start free
            </ButtonLink>
          </article>
          <article className="lp-pricing-card is-packs">
            <h3 className="pl-label-m">Credit packs</h3>
            <p className="lp-pricing-price">
              <span className="pl-display-m">$9</span>{' '}
              <span className="pl-body-s pl-faint">and up, one-off</span>
            </p>
            <p className="pl-body-s pl-muted">For bursts of work, no subscription.</p>
            <dl className="lp-pricing-packs">
              {CREDIT_PACKS.map((pack) => (
                <div key={pack.name}>
                  <dt>{pack.name}</dt>
                  <dd className="pl-mono-s">
                    <span>{pack.credits}</span> · <span>{pack.price}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="pl-body-s pl-faint">
              Flash mode uses {MODE_CREDIT_MULTIPLIERS.flash}× credits, Pro mode{' '}
              {MODE_CREDIT_MULTIPLIERS.pro}×.
            </p>
            <ButtonLink to="/app/billing">Buy credits</ButtonLink>
          </article>
        </div>
      </Container>
    </section>
  );
}
