import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { App } from './App';

describe('App', () => {
  it('identifies the bootstrapped Plotlume client', () => {
    expect(renderToStaticMarkup(<App />)).toContain('Plotlume');
  });
});
