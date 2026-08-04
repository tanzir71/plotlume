import { describe, expect, it } from 'vitest';

import { createApp } from './app';

describe('API app', () => {
  it('serves the public health endpoint with a request id', async () => {
    const response = await createApp().request('/health');

    expect(response.status).toBe(200);
    expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
    await expect(response.json()).resolves.toEqual({
      service: 'plotlume-api',
      status: 'ok',
    });
  });
});
