import { env } from 'cloudflare:workers';
import {
  MAX_DATASET_BYTES,
  estimateCreditReservation,
  normalizeDataset,
} from '@plotlume/contracts';
import { describe, expect, it } from 'vitest';

import { createApp, type Bindings } from './app';
import { measureGenerationInputBytes, type ChatCompletionRequest } from './generation';
import { D1Repository } from './repository';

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

function testApp() {
  let call = 0;
  const calls: ChatCompletionRequest[] = [];
  const app = createApp({
    sessionVerifier: {
      async verify(token) {
        if (!token.startsWith('session:')) throw new Error('invalid');
        return { sub: token.slice('session:'.length) };
      },
    },
    generationClient: {
      async complete(request) {
        calls.push(request);
        const content = call++ % 2 === 0 ? plan : card;
        return { content, inputTokens: 100, outputTokens: 50 };
      },
    },
  });
  return { app, calls };
}

function environment(): Bindings {
  return {
    ...(env as unknown as Bindings),
    ENVIRONMENT: 'local',
    APP_URL: 'https://app.plotlume.test',
    ALLOWED_ORIGINS: 'https://app.plotlume.test',
    DEEPSEEK_API_KEY: 'test',
    CLERK_JWKS_URL: 'https://clerk.test/jwks',
    CLERK_ISSUER: 'https://clerk.test',
    CLERK_AUTHORIZED_PARTIES: 'https://app.plotlume.test,http://localhost:5173',
    LEMON_SIGNING_SECRET: 'secret',
    LEMON_VARIANT_1000: 'v1',
    LEMON_VARIANT_4000: 'v4',
    LEMON_VARIANT_12000: 'v12',
  };
}

async function bootstrapAndKey(
  app: ReturnType<typeof createApp>,
  sub: string,
): Promise<{ accountId: string; key: string }> {
  const bootstrap = await app.request(
    '/internal/bootstrap',
    { method: 'POST', headers: { Authorization: `Bearer session:${sub}` } },
    environment(),
  );
  expect(bootstrap.status).toBe(200);
  const account = (await bootstrap.json()) as { id: string };
  const response = await app.request(
    '/internal/api-keys',
    {
      method: 'POST',
      headers: { Authorization: `Bearer session:${sub}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Test' }),
    },
    environment(),
  );
  expect(response.status).toBe(201);
  const created = (await response.json()) as { key: string };
  return { accountId: account.id, key: created.key };
}

describe('API integration', () => {
  it('allows configured browser origins and rejects unlisted CORS requests', async () => {
    const { app } = testApp();
    const corsEnvironment = {
      ...environment(),
      ALLOWED_ORIGINS:
        'https://app.plotlume.test, https://preview.plotlume.test, http://localhost:5173',
    } as Bindings;

    const preflight = await app.request(
      '/v1/public/charts/shared-id',
      {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://preview.plotlume.test',
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'authorization, content-type',
        },
      },
      corsEnvironment,
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe(
      'https://preview.plotlume.test',
    );
    expect(preflight.headers.get('access-control-allow-methods')).toBe(
      'GET, POST, DELETE, OPTIONS',
    );
    expect(preflight.headers.get('access-control-allow-headers')).toBe(
      'Authorization, Content-Type',
    );
    expect(preflight.headers.get('vary')).toContain('Origin');
    expect(preflight.headers.get('access-control-allow-credentials')).toBeNull();

    const allowed = await app.request(
      '/health',
      { headers: { Origin: 'http://localhost:5173' } },
      corsEnvironment,
    );
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(allowed.headers.get('access-control-allow-origin')).not.toBe('*');
    expect(allowed.headers.get('vary')).toContain('Origin');

    const rejected = await app.request(
      '/health',
      { headers: { Origin: 'https://attacker.example' } },
      corsEnvironment,
    );
    expect(rejected.status).toBe(403);
    expect(rejected.headers.get('access-control-allow-origin')).toBeNull();
    expect((await rejected.json()) as object).toMatchObject({
      error: { code: 'authorization_error' },
    });
  });

  it('bootstraps Clerk accounts and only returns raw API keys at creation', async () => {
    const { app } = testApp();
    const created = await bootstrapAndKey(app, 'dashboard-user');
    expect(created.key).toMatch(/^pl_live_/);

    const secondBootstrap = await app.request(
      '/internal/bootstrap',
      { method: 'POST', headers: { Authorization: 'Bearer session:dashboard-user' } },
      environment(),
    );
    expect(await secondBootstrap.json()).toMatchObject({ id: created.accountId, credits: 50 });
    const list = await app.request(
      '/internal/api-keys',
      { headers: { Authorization: 'Bearer session:dashboard-user' } },
      environment(),
    );
    const listed = await list.text();
    expect(list.status).toBe(200);
    expect(listed).not.toContain(created.key);
  });

  it('creates, reads, embeds, and soft-deletes a chart with owner isolation', async () => {
    const { app } = testApp();
    const owner = await bootstrapAndKey(app, 'chart-owner');
    const outsider = await bootstrapAndKey(app, 'chart-outsider');
    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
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
    expect(response.status).toBe(201);
    const created = (await response.json()) as {
      id: string;
      embed_url: string;
      credits: { charged: number; balance: number };
    };
    expect(created.embed_url).toMatch(/^https:\/\/app\.plotlume\.test\/e\//);
    expect(created.credits).toEqual({ charged: 1, balance: 49 });
    const opaqueId = created.embed_url.split('/').at(-1)!;

    expect(
      (
        await app.request(
          `/v1/charts/${created.id}`,
          { headers: { Authorization: `Bearer ${outsider.key}` } },
          environment(),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await app.request(
          `/v1/charts/${created.id}`,
          { headers: { Authorization: `Bearer ${owner.key}` } },
          environment(),
        )
      ).status,
    ).toBe(200);
    const publicResponse = await app.request(
      `/v1/public/charts/${opaqueId}`,
      { headers: { Origin: 'https://app.plotlume.test' } },
      environment(),
    );
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.headers.get('access-control-allow-origin')).toBe(
      'https://app.plotlume.test',
    );
    expect(publicResponse.headers.get('cache-control')).toBe('no-store');
    expect(publicResponse.headers.get('x-robots-tag')).toBe('noindex');
    expect(Object.keys((await publicResponse.json()) as object).sort()).toEqual([
      'card',
      'chart',
      'theme',
    ]);
    const redirect = await app.request(`/e/${opaqueId}`, undefined, environment());
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('location')).toBe(`https://app.plotlume.test/e/${opaqueId}`);
    expect(redirect.headers.get('cache-control')).toBe('no-store');

    expect(
      (
        await app.request(
          `/v1/charts/${created.id}`,
          { method: 'DELETE', headers: { Authorization: `Bearer ${owner.key}` } },
          environment(),
        )
      ).status,
    ).toBe(204);
    expect(
      (await app.request(`/v1/public/charts/${opaqueId}`, undefined, environment())).status,
    ).toBe(404);
  });

  it('returns stable request-id errors for authentication and oversized bodies', async () => {
    const { app } = testApp();
    const unauthorized = await app.request('/v1/usage', undefined, environment());
    const unauthorizedBody = (await unauthorized.json()) as {
      error: { requestId: string };
    };
    expect(unauthorized.status).toBe(401);
    expect(unauthorizedBody).toMatchObject({ error: { code: 'authentication_error' } });
    expect(unauthorizedBody.error.requestId).toBe(unauthorized.headers.get('x-request-id'));

    const owner = await bootstrapAndKey(app, 'body-owner');
    const tooLarge = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${owner.key}`,
          'Content-Type': 'application/json',
          'Content-Length': '600000',
        },
        body: '{}',
      },
      environment(),
    );
    expect(tooLarge.status).toBe(400);
    expect((await tooLarge.json()) as object).toMatchObject({
      error: { code: 'validation_error' },
    });
  });

  it('returns the stable insufficient-credits status and code before generation', async () => {
    const { app, calls } = testApp();
    const owner = await bootstrapAndKey(app, 'empty-credit-owner');
    await env.DB.prepare('UPDATE accounts SET credits = 0 WHERE id = ?')
      .bind(owner.accountId)
      .run();

    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'chart',
          mode: 'flash',
          data: { format: 'json', rows: [{ month: 'Jan', revenue: 1 }] },
        }),
      },
      environment(),
    );

    expect(response.status).toBe(402);
    expect((await response.json()) as object).toMatchObject({
      error: { code: 'insufficient_credits' },
    });
    expect(calls).toHaveLength(0);
  });

  it('accepts a valid JSON dataset near 128 KiB despite request-envelope overhead', async () => {
    const { app } = testApp();
    const owner = await bootstrapAndKey(app, 'near-limit-json-owner');
    const body = JSON.stringify({
      prompt: 'p'.repeat(1_000),
      mode: 'flash',
      data: {
        format: 'json',
        rows: [
          {
            month: 'Jan',
            revenue: 1,
            note: 'x'.repeat(MAX_DATASET_BYTES - 200),
          },
        ],
      },
    });
    expect(new TextEncoder().encode(body).byteLength).toBeGreaterThan(MAX_DATASET_BYTES);

    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body,
      },
      environment(),
    );

    expect(response.status).toBe(201);
  });

  it('rejects expanded normalized input repeatedly before reservation or model work', async () => {
    const { app, calls } = testApp();
    const owner = await bootstrapAndKey(app, 'control-csv-owner');
    const prefix = 'month,revenue,note\nJan,1,"';
    const suffix = '"';
    const csv = `${prefix}${'\u0001'.repeat(MAX_DATASET_BYTES - prefix.length - suffix.length)}${suffix}`;
    expect(new TextEncoder().encode(csv).byteLength).toBe(MAX_DATASET_BYTES);
    const body = JSON.stringify({
      prompt: 'chart',
      mode: 'flash',
      data: { format: 'csv', content: csv },
    });
    expect(new TextEncoder().encode(body).byteLength).toBeGreaterThan(5 * MAX_DATASET_BYTES);

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await app.request(
        '/v1/charts',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
          body,
        },
        environment(),
      );
      expect(response.status).toBe(400);
      expect((await response.json()) as object).toMatchObject({
        error: { code: 'validation_error' },
      });
    }

    expect(calls).toHaveLength(0);
    expect(await new D1Repository(env.DB).getAccount(owner.accountId)).toMatchObject({
      credits: 50,
      reservedCredits: 0,
    });
    expect(
      await env.DB.prepare('SELECT COUNT(*) AS count FROM credit_reservations WHERE account_id = ?')
        .bind(owner.accountId)
        .first(),
    ).toEqual({ count: 0 });
  });

  it('reserves from expanded normalized rows and covers bounded model usage when funded', async () => {
    const calls: ChatCompletionRequest[] = [];
    let call = 0;
    const encoder = new TextEncoder();
    const app = createApp({
      sessionVerifier: {
        async verify(token) {
          return { sub: token.replace('session:', '') };
        },
      },
      generationClient: {
        async complete(request) {
          calls.push(request);
          const promptBytes = encoder.encode(
            request.messages.map((message) => message.content).join('\n'),
          ).byteLength;
          return {
            content: call++ === 0 ? plan : card,
            inputTokens: Math.ceil(promptBytes / 3),
            outputTokens: request.maxTokens,
          };
        },
      },
    });
    const owner = await bootstrapAndKey(app, 'expanded-csv-owner');
    await env.DB.prepare('UPDATE accounts SET credits = 500 WHERE id = ?')
      .bind(owner.accountId)
      .run();
    const note = '"\n'.repeat(35_000);
    const csv = `month,revenue,note\nJan,1,"${note.replaceAll('"', '""')}"`;
    const rawBytes = encoder.encode(csv).byteLength;
    const normalized = normalizeDataset({ format: 'csv', content: csv });
    const serializedRowsBytes = encoder.encode(JSON.stringify(normalized.rows)).byteLength;
    const expectedReservation = estimateCreditReservation(
      'flash',
      measureGenerationInputBytes('chart', normalized.rows),
    );
    expect(rawBytes).toBeLessThan(MAX_DATASET_BYTES);
    expect(serializedRowsBytes).toBeGreaterThan(rawBytes);

    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'chart',
          mode: 'flash',
          data: { format: 'csv', content: csv },
        }),
      },
      environment(),
    );

    expect(response.status).toBe(201);
    const created = (await response.json()) as {
      credits: { charged: number; balance: number };
    };
    const reservation = await env.DB.prepare(
      'SELECT amount, status FROM credit_reservations WHERE account_id = ?',
    )
      .bind(owner.accountId)
      .first<{ amount: number; status: string }>();
    expect(reservation).toMatchObject({ status: 'settled' });
    expect(reservation!.amount).toBe(expectedReservation);
    expect(reservation!.amount).toBeGreaterThan(estimateCreditReservation('flash', rawBytes));
    expect(created.credits.charged).toBeLessThanOrEqual(reservation!.amount);
    expect(created.credits.balance).toBe(500 - created.credits.charged);
    expect(calls).toHaveLength(2);
  });

  it('bounds internal API-key bodies before parsing or inserting a key', async () => {
    const { app } = testApp();
    await app.request(
      '/internal/bootstrap',
      { method: 'POST', headers: { Authorization: 'Bearer session:bounded-internal' } },
      environment(),
    );
    const before = await env.DB.prepare('SELECT COUNT(*) AS count FROM api_keys').first<{
      count: number;
    }>();

    const response = await app.request(
      '/internal/api-keys',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer session:bounded-internal',
          'Content-Type': 'application/json',
        },
        body: `{"label":"${'x'.repeat(MAX_DATASET_BYTES)}"}`,
      },
      environment(),
    );

    expect(response.status).toBe(400);
    expect((await response.json()) as object).toMatchObject({
      error: { message: 'Request body exceeds 8 KiB' },
    });
    expect(await env.DB.prepare('SELECT COUNT(*) AS count FROM api_keys').first()).toEqual(before);
  });

  it('rejects an oversized internal body before touching D1', async () => {
    const { app } = testApp();
    const response = await app.request(
      '/internal/api-keys',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer session:no-db', 'Content-Type': 'application/json' },
        body: 'x'.repeat(MAX_DATASET_BYTES + 1),
      },
      {
        ...environment(),
        DB: {
          prepare() {
            throw new Error('D1 must not be touched');
          },
        } as unknown as D1Database,
      },
    );

    expect(response.status).toBe(400);
    expect((await response.json()) as object).toMatchObject({
      error: { message: 'Request body exceeds 8 KiB' },
    });
  });

  it('releases reservations and records only sanitized usage when the model times out', async () => {
    const app = createApp({
      sessionVerifier: {
        async verify(token) {
          return { sub: token.replace('session:', '') };
        },
      },
      generationClient: {
        async complete() {
          throw new DOMException('upstream included private body', 'TimeoutError');
        },
      },
    });
    const owner = await bootstrapAndKey(app, 'timeout-owner');
    const prompt = 'PRIVATE_PROMPT_SENTINEL';
    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          mode: 'pro',
          data: { format: 'json', rows: [{ private_input: 'PRIVATE_ROW_SENTINEL', value: 1 }] },
        }),
      },
      environment(),
    );

    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('upstream included private body');
    const account = await new D1Repository(env.DB).getAccount(owner.accountId);
    expect(account).toMatchObject({ credits: 50, reservedCredits: 0 });
    const usage = await env.DB.prepare(
      'SELECT status, error_code, input_tokens, output_tokens FROM usage_events WHERE account_id = ?',
    )
      .bind(owner.accountId)
      .first();
    expect(usage).toEqual({
      status: 'failed',
      error_code: 'GENERATION_FAILED',
      input_tokens: 0,
      output_tokens: 0,
    });
    const tables = await env.DB.prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'
       ORDER BY name`,
    ).all<{ name: string }>();
    const contents: unknown[] = [];
    for (const table of tables.results) {
      contents.push(await env.DB.prepare(`SELECT * FROM "${table.name}"`).all());
    }
    const dump = JSON.stringify(contents);
    expect(dump).not.toContain(prompt);
    expect(dump).not.toContain('PRIVATE_ROW_SENTINEL');
  });

  it('releases the reservation with sanitized usage when token accounting overflows', async () => {
    let call = 0;
    const app = createApp({
      sessionVerifier: {
        async verify(token) {
          return { sub: token.replace('session:', '') };
        },
      },
      generationClient: {
        async complete() {
          const content = call++ === 0 ? plan : card;
          return { content, inputTokens: Number.MAX_SAFE_INTEGER, outputTokens: 0 };
        },
      },
    });
    const owner = await bootstrapAndKey(app, 'accounting-overflow-owner');

    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'chart',
          mode: 'flash',
          data: { format: 'json', rows: [{ month: 'Jan', revenue: 1 }] },
        }),
      },
      environment(),
    );

    expect(response.status).toBe(502);
    expect((await response.json()) as object).toMatchObject({
      error: { code: 'generation_failed', message: 'Chart generation failed' },
    });
    expect(await new D1Repository(env.DB).getAccount(owner.accountId)).toMatchObject({
      credits: 50,
      reservedCredits: 0,
    });
    expect(
      await env.DB.prepare(
        `SELECT status, error_code, input_tokens, output_tokens, weighted_tokens
         FROM usage_events WHERE account_id = ?`,
      )
        .bind(owner.accountId)
        .first(),
    ).toEqual({
      status: 'failed',
      error_code: 'GENERATION_FAILED',
      input_tokens: 0,
      output_tokens: 0,
      weighted_tokens: 0,
    });
  });

  it('records billable successful upstream usage when shared repair fails', async () => {
    const responses = [plan, '{"title":"bad"}', 'still not JSON'];
    const app = createApp({
      sessionVerifier: {
        async verify(token) {
          return { sub: token.replace('session:', '') };
        },
      },
      generationClient: {
        async complete() {
          return { content: responses.shift()!, inputTokens: 7, outputTokens: 3 };
        },
      },
    });
    const owner = await bootstrapAndKey(app, 'repair-failure-owner');
    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'chart',
          mode: 'flash',
          data: { format: 'json', rows: [{ month: 'Jan', revenue: 1 }] },
        }),
      },
      environment(),
    );

    expect(response.status).toBe(502);
    const usage = await env.DB.prepare(
      'SELECT input_tokens, output_tokens, weighted_tokens FROM usage_events WHERE account_id = ?',
    )
      .bind(owner.accountId)
      .first();
    expect(usage).toEqual({ input_tokens: 21, output_tokens: 9, weighted_tokens: 39 });
  });

  it('rate-limits the sixth trial generation before another model call', async () => {
    let modelCalls = 0;
    const app = createApp({
      now: () => 123_456,
      sessionVerifier: {
        async verify(token) {
          return { sub: token.replace('session:', '') };
        },
      },
      generationClient: {
        async complete() {
          const content = modelCalls++ % 2 === 0 ? plan : card;
          return { content, inputTokens: 1, outputTokens: 1 };
        },
      },
    });
    const owner = await bootstrapAndKey(app, 'rate-owner');
    const request = () =>
      app.request(
        '/v1/charts',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'chart',
            mode: 'flash',
            data: { format: 'json', rows: [{ month: 'Jan', revenue: 1 }] },
          }),
        },
        environment(),
      );

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await request()).status).toBe(201);
    }
    const limited = await request();
    expect(limited.status).toBe(429);
    expect((await limited.json()) as object).toMatchObject({
      error: { code: 'rate_limited' },
    });
    expect(limited.headers.get('retry-after')).toBe('57');
    expect(modelCalls).toBe(10);
  });

  it('rejects an invalid APP_URL before rate limit, reservation, or model work', async () => {
    const { app, calls } = testApp();
    const owner = await bootstrapAndKey(app, 'invalid-app-url-owner');
    const response = await app.request(
      '/v1/charts',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${owner.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'chart',
          mode: 'flash',
          data: { format: 'json', rows: [{ month: 'Jan', revenue: 1 }] },
        }),
      },
      { ...environment(), APP_URL: 'http://insecure.example/path' },
    );

    expect(response.status).toBe(500);
    expect((await response.json()) as object).toMatchObject({
      error: { code: 'internal_error', message: 'Invalid application configuration' },
    });
    expect(calls).toHaveLength(0);
    expect(await new D1Repository(env.DB).getAccount(owner.accountId)).toMatchObject({
      credits: 50,
      reservedCredits: 0,
    });
    expect(
      await env.DB.prepare('SELECT COUNT(*) AS count FROM charts WHERE account_id = ?')
        .bind(owner.accountId)
        .first(),
    ).toEqual({ count: 0 });
    expect(
      await env.DB.prepare('SELECT COUNT(*) AS count FROM rate_limit_buckets WHERE account_id = ?')
        .bind(owner.accountId)
        .first(),
    ).toEqual({ count: 0 });
  });

  it('returns 401 only when Clerk verification fails', async () => {
    const { app } = testApp();
    const response = await app.request(
      '/internal/bootstrap',
      { method: 'POST', headers: { Authorization: 'Bearer invalid-session' } },
      environment(),
    );

    expect(response.status).toBe(401);
    expect((await response.json()) as object).toMatchObject({
      error: { code: 'authentication_error', message: 'Authentication failed' },
    });
  });

  it('reuses one Clerk verifier for repeated requests with the same JWT configuration', async () => {
    let factoryCalls = 0;
    const configurations: Array<Record<string, unknown>> = [];
    const app = createApp({
      sessionVerifierFactory(configuration) {
        factoryCalls += 1;
        configurations.push(configuration);
        return {
          async verify() {
            return { sub: 'cached-verifier-user' };
          },
        };
      },
    });

    for (let request = 0; request < 2; request += 1) {
      const response = await app.request(
        '/internal/bootstrap',
        { method: 'POST', headers: { Authorization: 'Bearer cached-token' } },
        environment(),
      );
      expect(response.status).toBe(200);
    }
    expect(factoryCalls).toBe(1);
    expect(configurations).toEqual([
      {
        jwksUrl: 'https://clerk.test/jwks',
        issuer: 'https://clerk.test',
        authorizedParties: 'https://app.plotlume.test,http://localhost:5173',
      },
    ]);
    expect(configurations[0]).not.toHaveProperty('audience');
  });

  it('lets downstream internal database failures reach the stable 500 handler', async () => {
    const { app } = testApp();
    const brokenEnvironment = {
      ...environment(),
      DB: {
        prepare() {
          throw new Error('private database detail');
        },
      } as unknown as D1Database,
    };
    const response = await app.request(
      '/internal/bootstrap',
      { method: 'POST', headers: { Authorization: 'Bearer session:database-failure' } },
      brokenEnvironment,
    );

    expect(response.status).toBe(500);
    const body = (await response.json()) as { error: { requestId: string; message: string } };
    expect(body.error).toMatchObject({ message: 'Internal server error' });
    expect(body.error.requestId).toBe(response.headers.get('x-request-id'));
    expect(JSON.stringify(body)).not.toContain('private database detail');
  });

  it('returns a stable JSON 404 envelope for unknown routes', async () => {
    const { app } = testApp();
    const response = await app.request('/does-not-exist', undefined, environment());

    expect(response.status).toBe(404);
    const body = (await response.json()) as { error: { requestId: string } };
    expect(body).toMatchObject({ error: { code: 'not_found', message: 'Route not found' } });
    expect(body.error.requestId).toBe(response.headers.get('x-request-id'));
  });
});
