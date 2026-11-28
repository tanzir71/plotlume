// @vitest-environment node
import { readFileSync } from 'node:fs';

import {
  DEFAULT_EMBED_SCRIPT_URL,
  EMBED_ATTRIBUTES,
  EMBED_EVENTS,
} from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

describe('README', () => {
  it('documents the script URL, every attribute and both events', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    expect(readme).toContain(DEFAULT_EMBED_SCRIPT_URL);
    for (const attribute of EMBED_ATTRIBUTES) expect(readme).toContain(`| \`${attribute}\``);
    expect(readme).toContain(EMBED_EVENTS.render);
    expect(readme).toContain(EMBED_EVENTS.error);
    expect(readme).toContain('## GitHub Pages');
  });
});
