import { describe, expect, it } from 'vitest';

import { Plotlume, PlotlumeError } from '@plotlume/sdk';
import * as clientEntry from '@plotlume/sdk/client';

describe('@plotlume/sdk', () => {
  it('resolves its focused client export', () => {
    expect(clientEntry).toBeDefined();
    expect(clientEntry.Plotlume).toBe(Plotlume);
    expect(PlotlumeError).toBeDefined();
  });
});
