import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

import { D1Repository } from './repository';

describe('D1 schema', () => {
  it('creates the accounts table with nonnegative reserved credits', async () => {
    await expect(
      env.DB.prepare(
        `INSERT INTO accounts
           (id, clerk_user_id, credits, reserved_credits, trial_granted, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind('account-1', 'clerk-1', 0, -1, 0, 1, 1)
        .run(),
    ).rejects.toThrow();

    const table = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'accounts'",
    ).first<{ name: string }>();
    expect(table?.name).toBe('accounts');
  });
});

describe('D1Repository', () => {
  it('bootstraps one 50-credit trial exactly once', async () => {
    const repository = new D1Repository(env.DB);

    const first = await repository.bootstrapAccount('clerk-user');
    const second = await repository.bootstrapAccount('clerk-user');

    expect(second).toEqual(first);
    expect(first.credits).toBe(50);
    expect(first.trialGranted).toBe(true);
    const ledger = await env.DB.prepare(
      'SELECT delta, reason FROM credit_ledger WHERE account_id = ?',
    )
      .bind(first.id)
      .all();
    expect(ledger.results).toEqual([{ delta: 50, reason: 'trial' }]);
  });

  it('atomically reserves only available nonnegative credits', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('reserve-user');

    await expect(repository.reserveCredits(account.id, 'request-1', 40)).resolves.toMatchObject({
      amount: 40,
      status: 'reserved',
    });
    await expect(repository.reserveCredits(account.id, 'request-2', 11)).resolves.toBeNull();
    await env.DB.prepare('UPDATE accounts SET credits = -1 WHERE id = ?').bind(account.id).run();
    await expect(repository.reserveCredits(account.id, 'request-3', 1)).resolves.toBeNull();

    const stored = await repository.getAccount(account.id);
    expect(stored?.reservedCredits).toBe(40);
  });

  it('releases one reservation once without consuming another active hold under retries', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('release-retry-user');
    await repository.reserveCredits(account.id, 'release-once', 10);
    await repository.reserveCredits(account.id, 'other-hold', 10);
    const usage = {
      mode: 'flash' as const,
      inputTokens: 0,
      outputTokens: 0,
      weightedTokens: 0,
      durationMs: 1,
    };

    await Promise.all([
      repository.releaseGeneration(account.id, 'release-once', usage, 'GENERATION_FAILED'),
      repository.releaseGeneration(account.id, 'release-once', usage, 'GENERATION_FAILED'),
    ]);

    expect(await repository.getAccount(account.id)).toMatchObject({ reservedCredits: 10 });
    const reservations = await env.DB.prepare(
      'SELECT request_id, status FROM credit_reservations WHERE account_id = ? ORDER BY request_id',
    )
      .bind(account.id)
      .all();
    expect(reservations.results).toEqual([
      { request_id: 'other-hold', status: 'reserved' },
      { request_id: 'release-once', status: 'released' },
    ]);
  });

  it('settles a reservation and persists only rendered chart artifacts', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('settle-user');
    await repository.reserveCredits(account.id, 'settle-request', 10);

    const settlement = await repository.settleGeneration({
      reservationRequestId: 'settle-request',
      accountId: account.id,
      actualCredits: 3,
      chart: {
        id: 'chart-1',
        opaqueId: 'opaque-1',
        spec: { version: '1', type: 'table', title: 'Safe', description: 'Safe', data: [{ x: 1 }] },
        card: { title: 'Card', summary: 'Summary', findings: ['Finding'] },
        theme: null,
      },
      usage: {
        mode: 'flash',
        inputTokens: 10,
        outputTokens: 5,
        weightedTokens: 20,
        durationMs: 25,
      },
    });

    expect(settlement.balance).toBe(47);
    await expect(repository.getChartForAccount('chart-1', account.id)).resolves.toMatchObject({
      opaqueId: 'opaque-1',
    });
    const accountAfter = await repository.getAccount(account.id);
    expect(accountAfter).toMatchObject({ credits: 47, reservedCredits: 0 });
    const columns = await env.DB.prepare('PRAGMA table_info(charts)').all<{ name: string }>();
    expect(columns.results.map((column) => column.name)).not.toContain('prompt');
  });

  it('fails closed and releases when actual credits exceed the reservation', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('fail-closed-user');
    await repository.reserveCredits(account.id, 'over-request', 2);

    await expect(
      repository.settleGeneration({
        reservationRequestId: 'over-request',
        accountId: account.id,
        actualCredits: 3,
        chart: {
          id: 'never',
          opaqueId: 'never',
          spec: {},
          card: {},
          theme: null,
        },
        usage: {
          mode: 'flash',
          inputTokens: 0,
          outputTokens: 0,
          weightedTokens: 0,
          durationMs: 1,
        },
      }),
    ).rejects.toThrow('exceeds reservation');

    expect(await repository.getAccount(account.id)).toMatchObject({
      credits: 50,
      reservedCredits: 0,
    });
    expect(await repository.getChartForAccount('never', account.id)).toBeNull();
  });

  it('fails closed if a reversal makes the account negative during generation', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('concurrent-reversal-user');
    await repository.reserveCredits(account.id, 'reversed-request', 10);
    await env.DB.prepare('UPDATE accounts SET credits = -1 WHERE id = ?').bind(account.id).run();

    await expect(
      repository.settleGeneration({
        reservationRequestId: 'reversed-request',
        accountId: account.id,
        actualCredits: 1,
        chart: {
          id: 'reversed-chart',
          opaqueId: 'reversed-opaque',
          spec: {},
          card: {},
          theme: null,
        },
        usage: {
          mode: 'flash',
          inputTokens: 1,
          outputTokens: 1,
          weightedTokens: 3,
          durationMs: 1,
        },
      }),
    ).rejects.toThrow('authorization failed');
    expect(await repository.getChartForAccount('reversed-chart', account.id)).toBeNull();
    expect(await repository.getAccount(account.id)).toMatchObject({
      credits: -1,
      reservedCredits: 0,
    });
  });

  it('soft deletion hides charts from both owner and public lookups', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('delete-user');
    await repository.reserveCredits(account.id, 'delete-request', 2);
    await repository.settleGeneration({
      reservationRequestId: 'delete-request',
      accountId: account.id,
      actualCredits: 1,
      chart: {
        id: 'delete-chart',
        opaqueId: 'delete-opaque',
        spec: { hidden: false },
        card: { title: 'Public' },
        theme: null,
      },
      usage: {
        mode: 'flash',
        inputTokens: 1,
        outputTokens: 1,
        weightedTokens: 3,
        durationMs: 1,
      },
    });

    expect(await repository.deleteChart('delete-chart', account.id)).toBe(true);
    expect(await repository.getChartForAccount('delete-chart', account.id)).toBeNull();
    expect(await repository.getPublicChart('delete-opaque')).toBeNull();
  });

  it('enforces five trial generations per minute with an atomic bucket', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('limited-user');

    for (let count = 1; count <= 5; count += 1) {
      await expect(repository.consumeGenerationRateLimit(account.id, 123)).resolves.toEqual({
        allowed: true,
        limit: 5,
        remaining: 5 - count,
      });
    }
    await expect(repository.consumeGenerationRateLimit(account.id, 123)).resolves.toEqual({
      allowed: false,
      limit: 5,
      remaining: 0,
    });
  });

  it('raises the generation limit to thirty after a paid order', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('paid-limit-user');
    await repository.creditPack({
      eventId: 'paid-limit-event',
      payloadHash: 'abc',
      externalOrderId: 'paid-limit-order',
      clerkUserId: 'paid-limit-user',
      variantId: 'paid-variant',
      credits: 1_000,
      totalAmount: 1_000,
    });

    for (let count = 1; count <= 30; count += 1) {
      await expect(repository.consumeGenerationRateLimit(account.id, 456)).resolves.toMatchObject({
        allowed: true,
        limit: 30,
      });
    }
    await expect(repository.consumeGenerationRateLimit(account.id, 456)).resolves.toEqual({
      allowed: false,
      limit: 30,
      remaining: 0,
    });
  });
});
