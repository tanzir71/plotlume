import { describe, expect, it } from 'vitest';

import * as sdk from './index';

describe('@plotlume/sdk', () => {
  it('is importable before client features are added', () => {
    expect(sdk).toBeDefined();
  });
});
