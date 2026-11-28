import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { DEFAULT_EMBED_SCRIPT_URL } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toEmbedSnippet } from './embed-snippet.js';

describe('toEmbedSnippet', () => {
  it('writes the module script and the element with inline JSON', () => {
    const html = toEmbedSnippet(FIXTURES_V2.pie.spec);
    const lines = html.split('\n');
    expect(lines[0]).toBe(`<script type="module" src="${DEFAULT_EMBED_SCRIPT_URL}"></script>`);
    expect(lines[1]).toBe('<plotlume-chart>');
    expect(
      JSON.parse(
        lines[2]!.trim().replace('<script type="application/json">', '').replace('</script>', ''),
      ),
    ).toEqual(FIXTURES_V2.pie.spec);
    expect(lines[3]).toBe('</plotlume-chart>');
  });

  it('applies options and escapes < inside the JSON', () => {
    const spec = { ...FIXTURES_V2.pie.spec, title: 'A </script> title' };
    const html = toEmbedSnippet(spec, {
      scriptUrl: './plotlume-chart.js',
      theme: 'dark',
      height: 320,
    });
    expect(html).toContain('<script type="module" src="./plotlume-chart.js"></script>');
    expect(html).toContain('<plotlume-chart theme="dark" height="320">');
    expect(html).toContain('A \\u003c/script> title');
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });
});
