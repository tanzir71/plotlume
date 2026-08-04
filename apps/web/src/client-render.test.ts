import { describe, expect, it } from 'vitest';

import { prepareClientRender } from './client-render';

describe('prepareClientRender', () => {
  it('hydrates server markup only when the normalized route stamp matches', () => {
    document.documentElement.setAttribute('data-plotlume-route', '/docs/');
    document.body.innerHTML = '<div id="root"><main>Docs</main></div>';
    const root = document.getElementById('root');
    if (!root) throw new Error('Missing test root');

    expect(prepareClientRender(document, root, '/docs')).toBe('hydrate');
    expect(root.textContent).toBe('Docs');
  });

  it('clears stale route markup and only server-owned head metadata before a client render', () => {
    document.documentElement.setAttribute('data-plotlume-route', '/');
    document.head.innerHTML = `
      <meta name="viewport" content="width=device-width">
      <title>Homepage</title>
      <meta name="description" content="Homepage" data-plotlume-meta>
      <script type="application/ld+json" data-plotlume-meta>{}</script>
    `;
    document.body.innerHTML = '<div id="root"><main>Homepage</main></div>';
    const root = document.getElementById('root');
    if (!root) throw new Error('Missing test root');

    expect(prepareClientRender(document, root, '/app/playground/')).toBe('render');
    expect(root.hasChildNodes()).toBe(false);
    expect(document.head.querySelector('title')).toBeNull();
    expect(document.head.querySelector('[data-plotlume-meta]')).toBeNull();
    expect(document.head.querySelector('meta[name="viewport"]')).not.toBeNull();
  });
});
