// @vitest-environment node
import { readFileSync } from 'node:fs';

import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

const read = (name: string): string =>
  readFileSync(new URL(`../demo/${name}`, import.meta.url), 'utf8');

describe('GitHub Pages demo', () => {
  it('loads the bundle and shows three charts', () => {
    const html = read('index.html');
    expect(html).toContain('<script type="module" src="../dist/plotlume-chart.js"></script>');
    expect(html.match(/<plotlume-chart[\s>]/g)).toHaveLength(3);
    expect(html).toContain('src="./revenue-by-channel.json"');
  });

  it('contains only valid v2 specs', () => {
    const html = read('index.html');
    const inline = [...html.matchAll(/<script type="application\/json">([\s\S]*?)<\/script>/g)].map(
      (match) => JSON.parse(match[1]!) as unknown,
    );
    expect(inline).toHaveLength(2);
    for (const spec of [...inline, JSON.parse(read('revenue-by-channel.json')) as unknown]) {
      expect(chartSpecV2Schema.safeParse(spec).success).toBe(true);
    }
  });
});
