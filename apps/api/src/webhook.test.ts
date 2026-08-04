import { env } from 'cloudflare:workers';
import { MAX_DATASET_BYTES } from '@plotlume/contracts';
import { describe, expect, it } from 'vitest';

import { createApp, type Bindings } from './app';
import { D1Repository } from './repository';

const signingSecret = 'lemon-test-secret';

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
    LEMON_SIGNING_SECRET: signingSecret,
    LEMON_VARIANT_1000: 'variant-1000',
    LEMON_VARIANT_4000: 'variant-4000',
    LEMON_VARIANT_12000: 'variant-12000',
  };
}

async function signature(body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function eventBody(
  eventName: 'order_created' | 'order_refunded',
  orderId: string,
  refundedAmount = 0,
): string {
  return JSON.stringify({
    meta: {
      event_name: eventName,
      custom_data: { clerk_user_id: 'lemon-user' },
    },
    data: {
      id: orderId,
      attributes: {
        total: 1_000,
        refunded_amount: refundedAmount,
        first_order_item: { variant_id: 'variant-1000' },
      },
    },
  });
}

async function deliver(app: ReturnType<typeof createApp>, body: string) {
  return app.request(
    '/webhooks/lemon-squeezy',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Signature': await signature(body),
      },
      body,
    },
    environment(),
  );
}

describe('Lemon Squeezy webhook', () => {
  it('rejects an invalid signature before parsing or database work', async () => {
    const app = createApp();
    const response = await app.request(
      '/webhooks/lemon-squeezy',
      { method: 'POST', headers: { 'X-Signature': '00' }, body: '{invalid' },
      environment(),
    );

    expect(response.status).toBe(401);
    const events = await env.DB.prepare('SELECT COUNT(*) AS count FROM webhook_events').first<{
      count: number;
    }>();
    expect(events?.count).toBe(0);
  });

  it('rejects an oversized body before signature verification or database work', async () => {
    const app = createApp();
    const response = await app.request(
      '/webhooks/lemon-squeezy',
      { method: 'POST', body: 'x'.repeat(MAX_DATASET_BYTES + 1) },
      environment(),
    );

    expect(response.status).toBe(400);
    expect(await env.DB.prepare('SELECT COUNT(*) AS count FROM webhook_events').first()).toEqual({
      count: 0,
    });
  });

  it('credits a paid pack exactly once and stores no full payload', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('lemon-user');
    const app = createApp();
    const body = eventBody('order_created', 'order-1');

    expect((await deliver(app, body)).status).toBe(200);
    expect((await deliver(app, body)).status).toBe(200);

    expect(await repository.getAccount(account.id)).toMatchObject({ credits: 1_050 });
    const ledger = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM credit_ledger WHERE reason = 'purchase'",
    ).first<{ count: number }>();
    expect(ledger?.count).toBe(1);
    const columns = await env.DB.prepare('PRAGMA table_info(webhook_events)').all<{
      name: string;
    }>();
    expect(columns.results.map((column) => column.name)).not.toContain('payload');
  });

  it('applies only cumulative partial-refund deltas, then completes a full refund', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('lemon-user');
    const app = createApp();
    await deliver(app, eventBody('order_created', 'order-2'));
    await env.DB.prepare('UPDATE accounts SET credits = 100 WHERE id = ?').bind(account.id).run();

    expect((await deliver(app, eventBody('order_refunded', 'order-2', 250))).status).toBe(200);
    const sixtyPercent = eventBody('order_refunded', 'order-2', 600);
    expect((await deliver(app, sixtyPercent)).status).toBe(200);
    expect((await deliver(app, sixtyPercent)).status).toBe(200);
    expect((await deliver(app, eventBody('order_refunded', 'order-2', 1_000))).status).toBe(200);

    expect(await repository.getAccount(account.id)).toMatchObject({ credits: -900 });
    expect(await repository.reserveCredits(account.id, 'negative-request', 1)).toBeNull();
    const reversals = await env.DB.prepare(
      "SELECT delta, reference FROM credit_ledger WHERE reason = 'reversal' ORDER BY created_at, reference",
    ).all<{ delta: number; reference: string }>();
    expect(reversals.results.map((entry) => entry.delta)).toEqual([-250, -350, -400]);
    const order = await env.DB.prepare(
      'SELECT total_amount, refunded_amount, refunded_credits, status FROM orders WHERE external_order_id = ?',
    )
      .bind('order-2')
      .first();
    expect(order).toEqual({
      total_amount: 1_000,
      refunded_amount: 1_000,
      refunded_credits: 1_000,
      status: 'reversed',
    });
  });
});
