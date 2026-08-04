import { describe, expect, it } from 'vitest';

import { app } from './app';

describe('API app', () => {
  it('responds to the bootstrap health route', async () => {
    const response = await app.request('/');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      service: 'plotlume-api',
      status: 'ok',
    });
  });
});
