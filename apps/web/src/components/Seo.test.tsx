import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Seo } from './Seo';

describe('Seo', () => {
  it('renders deterministic prerender-safe metadata without running effects', () => {
    const markup = renderToStaticMarkup(
      <Seo
        title="Static route title"
        description="Static route description"
        path="/static-route"
        noindex
      />,
    );

    expect(markup).toContain('<title>Static route title</title>');
    expect(markup).toContain('name="description" content="Static route description"');
    expect(markup).toContain('rel="canonical" href="https://plotlume.com/static-route"');
    expect(markup).toContain('name="robots" content="noindex,nofollow"');
    expect(markup).toContain('application/ld+json');
  });
});
