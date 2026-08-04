import { describe, expect, it } from 'vitest';

import { chartAnimationActive } from './chartPresentation';

describe('chart presentation', () => {
  it('renders complete charts immediately and remains reduced-motion safe', () => {
    expect(chartAnimationActive).toBe(false);
  });
});
