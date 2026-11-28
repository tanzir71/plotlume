import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toCanonicalJson } from './json.js';

describe('toCanonicalJson', () => {
  it('sorts keys at every level and ends with a newline', () => {
    const json = toCanonicalJson(FIXTURES_V2.column.spec);
    expect(json.endsWith('}\n')).toBe(true);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual([
      'data',
      'description',
      'encoding',
      'options',
      'title',
      'type',
      'version',
    ]);
    expect(json).toContain('{\n      "channel": "Search",\n      "visits": 48\n    }');
  });

  it('is stable regardless of input key order and rejects invalid specs', () => {
    const { title, ...rest } = FIXTURES_V2.line.spec;
    expect(toCanonicalJson({ title, ...rest })).toBe(toCanonicalJson(FIXTURES_V2.line.spec));
    expect(() => toCanonicalJson({ version: '2' })).toThrow(RenderError);
  });
});
