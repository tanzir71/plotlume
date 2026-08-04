import { describe, expect, it } from 'vitest';

import * as clientEntry from '@plotlume/sdk/client';

describe('@plotlume/sdk', () => {
  it('resolves its focused client export', () => {
    expect(clientEntry).toBeDefined();
  });
});
