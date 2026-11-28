import { env } from 'cloudflare:workers';
import { SVG_CONTENT_TYPE } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { createApp, type Bindings } from './app';

const plan = JSON.stringify({
  transform: {},
  chart: {
    version: '1',
    type: 'bar',
    title: 'Revenue',
    description: 'Revenue by month',
    xKey: 'month',
    series: [{ key: 'revenue', label: 'Revenue' }],
  },
});
const card = JSON.stringify({
  title: 'Revenue',
  summary: 'Revenue peaked in March.',
  findings: ['March revenue is 30.'],
});

function environment(): Bindings {
  return {
    ...(env as unknown as Bindings),
    ENVIRONMENT: 'local',
    APP_URL: 'https://app.plotlume.test',
    ALLOWED_ORIGINS: 'https://app.plotlume.test',
    DEEPSEEK_API_KEY: 'test',
    CLERK_JWKS_URL: 'https://clerk.test/jwks',
    CLERK_ISSUER: 'https://clerk.test',
    CLERK_AUTHORIZED_PARTIES: 'https://app.plotlume.test',
    LEMON_SIGNING_SECRET: 'secret',
    LEMON_VARIANT_1000: 'v1',
    LEMON_VARIANT_4000: 'v4',
    LEMON_VARIANT_12000: 'v12',
  };
}

async function createPublicChart(): Promise<{
  app: ReturnType<typeof createApp>;
  opaqueId: string;
}> {
  let call = 0;
  const app = createApp({
    sessionVerifier: {
      async verify(token) {
        return { sub: token.slice('session:'.length) };
      },
    },
    generationClient: {
      async complete() {
        const content = call++ % 2 === 0 ? plan : card;
        return { content, inputTokens: 100, outputTokens: 50 };
      },
    },
  });
  const session = { Authorization: 'Bearer session:v2-owner' };
  expect(
    (await app.request('/internal/bootstrap', { method: 'POST', headers: session }, environment()))
      .status,
  ).toBe(200);
  const keyResponse = await app.request(
    '/internal/api-keys',
    {
      method: 'POST',
      headers: { ...session, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'V2' }),
    },
    environment(),
  );
  const { key } = (await keyResponse.json()) as { key: string };
  const created = await app.request(
    '/v1/charts',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Plot monthly revenue',
        mode: 'flash',
        data: {
          format: 'json',
          rows: [
            { month: 'Jan', revenue: 10 },
            { month: 'Mar', revenue: 30 },
          ],
        },
      }),
    },
    environment(),
  );
  expect(created.status).toBe(201);
  const { embed_url } = (await created.json()) as { embed_url: string };
  return { app, opaqueId: embed_url.split('/').at(-1)! };
}

describe('v2 public routes in the app', () => {
  it('serves a stored v1 chart as a v2 spec and as svg', async () => {
    const { app, opaqueId } = await createPublicChart();
    const spec = await app.request(`/v2/public/charts/${opaqueId}/spec`, undefined, environment());
    expect(spec.status).toBe(200);
    expect(spec.headers.get('cache-control')).toBe('no-store');
    const body = (await spec.json()) as {
      version: string;
      spec: { type: string; encoding: unknown };
    };
    expect(body.version).toBe('2');
    expect(body.spec.type).toBe('column');
    expect(body.spec.encoding).toEqual({ category: 'month', value: 'revenue' });

    const svg = await app.request(
      `/v2/public/charts/${opaqueId}/svg?theme=dark&width=480`,
      undefined,
      environment(),
    );
    expect(svg.status).toBe(200);
    expect(svg.headers.get('content-type')).toBe(SVG_CONTENT_TYPE);
    const text = await svg.text();
    expect(text.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="480"')).toBe(true);
    expect(text.match(/data-pl-mark="bar"/g)).toHaveLength(2);
  });

  it('uses the standard error body for unknown charts and bad options', async () => {
    const { app, opaqueId } = await createPublicChart();
    const missing = await app.request('/v2/public/charts/nope/svg', undefined, environment());
    expect(missing.status).toBe(404);
    const missingBody = (await missing.json()) as { error: { code: string; requestId: string } };
    expect(missingBody.error.code).toBe('not_found');
    expect(missingBody.error.requestId).toBe(missing.headers.get('x-request-id'));
    const bad = await app.request(
      `/v2/public/charts/${opaqueId}/svg?width=50`,
      undefined,
      environment(),
    );
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { error: { code: string } }).error.code).toBe('validation_error');
  });
});
