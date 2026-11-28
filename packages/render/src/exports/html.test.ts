import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toHtmlDocument } from './html.js';

describe('toHtmlDocument', () => {
  it('wraps the chart svg and a data table in a standalone page', () => {
    const html = toHtmlDocument(FIXTURES_V2.column.spec, { lang: 'de' });
    expect(html.startsWith('<!doctype html>\n<html lang="de">')).toBe(true);
    expect(html).toContain('<title>Visits by channel</title>');
    expect(html).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(html).toContain('<th scope="col">channel</th>');
    expect(html).toContain('<td>Search</td><td>48</td>');
  });

  it('passes render options through and rejects invalid specs', () => {
    const html = toHtmlDocument(FIXTURES_V2.line.spec, { theme: 'dark', width: 800 });
    expect(html).toContain('viewBox="0 0 800 400"');
    expect(html).toContain('background:#181b1e');
    expect(() => toHtmlDocument({ version: '2' })).toThrow(RenderError);
  });
});
