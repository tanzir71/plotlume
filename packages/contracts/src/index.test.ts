import { describe, expect, it } from 'vitest';

import * as contracts from './index';

describe('@plotlume/contracts', () => {
  it('is importable before domain contracts are added', () => {
    expect(contracts).toBeDefined();
  });
});
