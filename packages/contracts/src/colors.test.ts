import { describe, expect, it } from 'vitest';

import { cssColorSchema } from './theme.js';

describe('CSS color validation', () => {
  it.each([
    '#fff',
    '#7c3aed',
    '#7c3aed80',
    'transparent',
    'rebeccapurple',
    'rgb(10, 20, 30)',
    'rgba(10, 20, 30, 0.5)',
    'rgb(10 20 30 / 50%)',
    'hsl(260, 80%, 50%)',
    'hsla(260, 80%, 50%, 0.5)',
    'hsl(260deg 80% 50% / 50%)',
    'oklch(0.62 0.2 260)',
    'oklch(62% 0.2 260deg / 0.8)',
  ])('accepts supported valid color %s', (color) => {
    expect(cssColorSchema.parse(color)).toBe(color);
  });

  it.each([
    'hwb(/ / /)',
    'lab(50% 0 0)',
    'oklch(/ / /)',
    'oklch(0.6 0.2)',
    'oklch(2 0.2 260)',
    'oklch(0.6 -0.2 260)',
    'rgb(256 0 0)',
    'rgb(10 20 / 50%)',
    'rgb(10, 20, 30 / 0.5)',
    'rgb(10%, 20, 30%)',
    'rgba(10, 20, 30)',
    'hsl(260 80 50)',
    'hsl(260, 80%, 50% / 0.5)',
    'url(javascript:alert(1))',
    'var(--accent)',
    'red; background: black',
  ])('rejects malformed or unsupported color %s', (color) => {
    expect(() => cssColorSchema.parse(color)).toThrow();
  });
});
