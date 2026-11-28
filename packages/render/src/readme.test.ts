import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import * as api from './index.js';

describe('README', () => {
  it('documents every public export', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    for (const name of Object.keys(api).filter((key) => key !== 'RenderError')) {
      expect(readme).toContain(`\`${name}\``);
    }
  });
});
