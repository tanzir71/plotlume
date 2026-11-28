import { describe, expect, it } from 'vitest';

import { FIXTURES_V2 } from './fixtures-v2.js';
import { LIGHT_PALETTE, allowedColors, resolvePalette } from './palette.js';
import { checkChart, checkWellFormed, countMarks } from './render-conformance.js';

const fixture = FIXTURES_V2.column;
const good = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400" role="img" aria-labelledby="pl-title pl-desc">',
  '<title id="pl-title">Visits by channel</title>',
  '<desc id="pl-desc">Visits in March 2025, thousands.</desc>',
  '<rect width="640" height="400" fill="#ffffff"/>',
  ...[0, 1, 2, 3, 4].map(
    (i) =>
      `<rect data-pl-mark="bar" x="${10 + i * 20}" y="10" width="12.5" height="40" fill="#134e5a"/>`,
  ),
  '</svg>',
].join('');

describe('checkChart', () => {
  it('accepts a conforming svg', () => {
    expect(checkChart(fixture, good)).toEqual([]);
  });

  it('reports mark count, color, rounding and nesting problems', () => {
    const bad = good
      .replace('fill="#134e5a"/>', 'fill="#ff0000"/>')
      .replace('width="12.5"', 'width="12.3456"')
      .replace('</svg>', '<g></svg>');
    const problems = checkChart(fixture, bad.replace(/data-pl-mark="bar"/, 'data-pl-mark="dot"'));
    expect(problems).toContain('expected 5 "bar" marks, found 4');
    expect(problems).toContain('mark kind "dot" is not allowed for column');
    expect(problems).toContain('color outside the palette: fill="#ff0000"');
    expect(problems).toContain('unrounded number in attribute: width="12.3456"');
    expect(problems.some((problem) => problem.startsWith('closing </svg>'))).toBe(true);
  });

  it('checks the requested size and theme', () => {
    expect(checkChart(fixture, good, { width: 800 })).toContain('viewBox must be "0 0 800 400"');
    expect(checkChart(fixture, good, { theme: 'dark' })).toContain(
      'background rect must use palette.background',
    );
  });
});

describe('helpers', () => {
  it('counts marks and flags unescaped text', () => {
    expect(countMarks(good)).toEqual({ bar: 5 });
    expect(checkWellFormed('<svg><text>a < b</text></svg>')).toEqual([
      'stray < or > outside a tag (text must be escaped)',
    ]);
  });

  it('resolves theme overrides into the allowed colors', () => {
    const palette = resolvePalette(undefined, {
      mode: 'light',
      accent: '#ff6600',
      background: '#fafafa',
      foreground: '#111111',
      grid: '#eeeeee',
      palette: ['#123456'],
      font: 'system',
      radius: 4,
    });
    expect(palette.categorical).toEqual(['#123456']);
    expect(allowedColors(palette).has('#ff6600')).toBe(true);
    expect(allowedColors(LIGHT_PALETTE).size).toBe(18);
  });
});
