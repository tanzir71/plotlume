import { describe, expect, it } from 'vitest';

import { bootstrapStatusSchema } from '@plotlume/contracts/schemas/bootstrap';

describe('@plotlume/contracts', () => {
  it('resolves its focused bootstrap schema export', () => {
    expect(
      bootstrapStatusSchema.parse({
        service: 'plotlume-api',
        status: 'ok',
      }),
    ).toEqual({
      service: 'plotlume-api',
      status: 'ok',
    });
  });
});
