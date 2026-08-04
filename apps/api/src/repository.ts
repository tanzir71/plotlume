import type { GeneratedCard, Mode, ThemeTokens } from '@plotlume/contracts';
import type { ChartSpecV1 } from '@plotlume/contracts';

export interface Account {
  id: string;
  clerkUserId: string;
  credits: number;
  reservedCredits: number;
  trialGranted: boolean;
}

export interface StoredChart {
  id: string;
  opaqueId: string;
  accountId: string;
  spec: ChartSpecV1;
  card: GeneratedCard;
  theme: ThemeTokens | null;
  createdAt: number;
}

interface AccountRow {
  id: string;
  clerk_user_id: string;
  credits: number;
  reserved_credits: number;
  trial_granted: number;
}

interface ChartRow {
  id: string;
  opaque_id: string;
  account_id: string;
  chart_spec_json: string;
  card_json: string;
  theme_json: string | null;
  created_at: number;
}

export interface UsageWrite {
  mode: Mode;
  inputTokens: number;
  outputTokens: number;
  weightedTokens: number;
  durationMs: number;
}

export interface SettlementInput {
  reservationRequestId: string;
  accountId: string;
  actualCredits: number;
  chart: {
    id: string;
    opaqueId: string;
    spec: unknown;
    card: unknown;
    theme: unknown | null;
  };
  usage: UsageWrite;
}

export interface ApiKeyRecord {
  id: string;
  accountId: string;
  prefix: string;
  label: string;
  createdAt: number;
  revokedAt: number | null;
}

export interface OrderMutationResult {
  duplicate: boolean;
  balance: number;
}

/** Ten minutes exceeds the 120-second Pro timeout and leaves recovery headroom. */
export const CREDIT_RESERVATION_TTL_MS = 10 * 60 * 1_000;

function accountFromRow(row: AccountRow): Account {
  return {
    id: row.id,
    clerkUserId: row.clerk_user_id,
    credits: row.credits,
    reservedCredits: row.reserved_credits,
    trialGranted: row.trial_granted === 1,
  };
}

function chartFromRow(row: ChartRow): StoredChart {
  return {
    id: row.id,
    opaqueId: row.opaque_id,
    accountId: row.account_id,
    spec: JSON.parse(row.chart_spec_json) as ChartSpecV1,
    card: JSON.parse(row.card_json) as GeneratedCard,
    theme: row.theme_json === null ? null : (JSON.parse(row.theme_json) as ThemeTokens),
    createdAt: row.created_at,
  };
}

export class D1Repository {
  constructor(
    private readonly db: D1Database,
    private readonly now: () => number = Date.now,
    private readonly randomId: () => string = () => crypto.randomUUID(),
  ) {}

  async bootstrapAccount(clerkUserId: string): Promise<Account> {
    const now = this.now();
    await this.db
      .prepare(
        `INSERT OR IGNORE INTO accounts
           (id, clerk_user_id, credits, reserved_credits, trial_granted, created_at, updated_at)
         VALUES (?, ?, 0, 0, 0, ?, ?)`,
      )
      .bind(this.randomId(), clerkUserId, now, now)
      .run();
    let account = await this.getAccountByClerkUserId(clerkUserId);
    if (!account) throw new Error('Account bootstrap failed');
    if (!account.trialGranted) {
      await this.db.batch([
        this.db
          .prepare(
            `UPDATE accounts
             SET credits = credits + 50, trial_granted = 1, updated_at = ?
             WHERE id = ? AND trial_granted = 0`,
          )
          .bind(now, account.id),
        this.db
          .prepare(
            `INSERT OR IGNORE INTO credit_ledger
               (id, account_id, delta, reason, reference, balance_after, created_at)
             SELECT ?, id, 50, 'trial', ?, credits, ? FROM accounts WHERE id = ?`,
          )
          .bind(this.randomId(), `trial:${account.id}`, now, account.id),
      ]);
      account = await this.getAccount(account.id);
      if (!account) throw new Error('Account bootstrap failed');
    }
    return account;
  }

  async getAccount(id: string): Promise<Account | null> {
    const row = await this.db
      .prepare(
        'SELECT id, clerk_user_id, credits, reserved_credits, trial_granted FROM accounts WHERE id = ?',
      )
      .bind(id)
      .first<AccountRow>();
    return row ? accountFromRow(row) : null;
  }

  async getAccountByClerkUserId(clerkUserId: string): Promise<Account | null> {
    const row = await this.db
      .prepare(
        `SELECT id, clerk_user_id, credits, reserved_credits, trial_granted
         FROM accounts WHERE clerk_user_id = ?`,
      )
      .bind(clerkUserId)
      .first<AccountRow>();
    return row ? accountFromRow(row) : null;
  }

  async insertApiKey(input: {
    id: string;
    accountId: string;
    prefix: string;
    hash: string;
    label: string;
  }): Promise<ApiKeyRecord> {
    const createdAt = this.now();
    await this.db
      .prepare(
        `INSERT INTO api_keys (id, account_id, prefix, key_hash, label, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(input.id, input.accountId, input.prefix, input.hash, input.label, createdAt)
      .run();
    return {
      id: input.id,
      accountId: input.accountId,
      prefix: input.prefix,
      label: input.label,
      createdAt,
      revokedAt: null,
    };
  }

  async listApiKeys(accountId: string): Promise<ApiKeyRecord[]> {
    const result = await this.db
      .prepare(
        `SELECT id, account_id, prefix, label, created_at, revoked_at
         FROM api_keys WHERE account_id = ? ORDER BY created_at, id`,
      )
      .bind(accountId)
      .all<{
        id: string;
        account_id: string;
        prefix: string;
        label: string;
        created_at: number;
        revoked_at: number | null;
      }>();
    return result.results.map((row) => ({
      id: row.id,
      accountId: row.account_id,
      prefix: row.prefix,
      label: row.label,
      createdAt: row.created_at,
      revokedAt: row.revoked_at,
    }));
  }

  async findAccountByApiKeyHash(hash: string): Promise<Account | null> {
    const row = await this.db
      .prepare(
        `SELECT a.id, a.clerk_user_id, a.credits, a.reserved_credits, a.trial_granted
         FROM api_keys k JOIN accounts a ON a.id = k.account_id
         WHERE k.key_hash = ? AND k.revoked_at IS NULL`,
      )
      .bind(hash)
      .first<AccountRow>();
    return row ? accountFromRow(row) : null;
  }

  async revokeApiKey(accountId: string, keyId: string): Promise<boolean> {
    const result = await this.db
      .prepare(
        `UPDATE api_keys SET revoked_at = ?
         WHERE id = ? AND account_id = ? AND revoked_at IS NULL`,
      )
      .bind(this.now(), keyId, accountId)
      .run();
    return result.meta.changes === 1;
  }

  async reserveCredits(
    accountId: string,
    requestId: string,
    amount: number,
  ): Promise<{ id: string; amount: number; status: 'reserved' } | null> {
    if (!Number.isInteger(amount) || amount <= 0)
      throw new RangeError('Invalid reservation amount');
    const id = this.randomId();
    const now = this.now();
    const expiresAt = now + CREDIT_RESERVATION_TTL_MS;
    await this.db.batch([
      this.db
        .prepare(
          `UPDATE accounts
           SET reserved_credits = reserved_credits - COALESCE((
             SELECT SUM(amount) FROM credit_reservations
             WHERE account_id = ? AND status = 'reserved' AND expires_at <= ?
           ), 0), updated_at = ?
           WHERE id = ?`,
        )
        .bind(accountId, now, now, accountId),
      this.db
        .prepare(
          `UPDATE credit_reservations SET status = 'expired', settled_at = ?
           WHERE account_id = ? AND status = 'reserved' AND expires_at <= ?`,
        )
        .bind(now, accountId, now),
      this.db
        .prepare(
          `INSERT OR IGNORE INTO credit_reservations
             (id, request_id, account_id, amount, status, created_at, expires_at)
           SELECT ?, ?, id, ?, 'reserved', ?, ? FROM accounts
           WHERE id = ? AND credits >= 0 AND credits - reserved_credits >= ?`,
        )
        .bind(id, requestId, amount, now, expiresAt, accountId, amount),
      this.db
        .prepare(
          `UPDATE accounts SET reserved_credits = reserved_credits + ?, updated_at = ?
           WHERE id = ? AND EXISTS (
             SELECT 1 FROM credit_reservations
             WHERE request_id = ? AND account_id = ? AND id = ? AND status = 'reserved'
           )`,
        )
        .bind(amount, now, accountId, requestId, accountId, id),
    ]);
    const row = await this.db
      .prepare(
        `SELECT id, amount, status FROM credit_reservations
         WHERE request_id = ? AND account_id = ? AND id = ?`,
      )
      .bind(requestId, accountId, id)
      .first<{ id: string; amount: number; status: 'reserved' }>();
    return row ?? null;
  }

  async consumeGenerationRateLimit(
    accountId: string,
    minute: number,
  ): Promise<{ allowed: boolean; limit: number; remaining: number }> {
    const paid = await this.db
      .prepare("SELECT 1 AS paid FROM orders WHERE account_id = ? AND status = 'paid' LIMIT 1")
      .bind(accountId)
      .first<{ paid: number }>();
    const limit = paid ? 30 : 5;
    const results = await this.db.batch([
      this.db
        .prepare('DELETE FROM rate_limit_buckets WHERE account_id = ? AND minute < ?')
        .bind(accountId, minute - 24 * 60),
      this.db
        .prepare(
          `INSERT INTO rate_limit_buckets (account_id, minute, count) VALUES (?, ?, 1)
           ON CONFLICT(account_id, minute) DO UPDATE SET count = count + 1
           WHERE count < ?
           RETURNING count`,
        )
        .bind(accountId, minute, limit),
    ]);
    const bucket = results[1]?.results[0] as { count: number } | undefined;
    return bucket
      ? { allowed: true, limit, remaining: limit - bucket.count }
      : { allowed: false, limit, remaining: 0 };
  }

  async releaseGeneration(
    accountId: string,
    requestId: string,
    usage: UsageWrite,
    errorCode: string,
  ): Promise<void> {
    const reservation = await this.db
      .prepare(
        `SELECT id, amount FROM credit_reservations
         WHERE request_id = ? AND account_id = ? AND status = 'reserved' AND expires_at > ?`,
      )
      .bind(requestId, accountId, this.now())
      .first<{ id: string; amount: number }>();
    if (!reservation) return;
    const now = this.now();
    await this.db.batch([
      this.db
        .prepare(
          `UPDATE accounts
           SET reserved_credits = reserved_credits - ?, updated_at = ?
           WHERE id = ? AND reserved_credits >= ?
             AND EXISTS (
               SELECT 1 FROM credit_reservations
               WHERE id = ? AND account_id = ? AND status = 'reserved' AND expires_at > ?
             )`,
        )
        .bind(
          reservation.amount,
          now,
          accountId,
          reservation.amount,
          reservation.id,
          accountId,
          now,
        ),
      this.db
        .prepare(
          `UPDATE credit_reservations SET status = 'released', settled_at = ?
           WHERE id = ? AND status = 'reserved' AND expires_at > ?`,
        )
        .bind(now, reservation.id, now),
      this.db
        .prepare(
          `INSERT OR IGNORE INTO usage_events
             (id, request_id, account_id, chart_id, mode, input_tokens, output_tokens,
              weighted_tokens, credits_charged, duration_ms, status, error_code, created_at)
           VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 0, ?, 'failed', ?, ?)`,
        )
        .bind(
          this.randomId(),
          requestId,
          accountId,
          usage.mode,
          usage.inputTokens,
          usage.outputTokens,
          usage.weightedTokens,
          usage.durationMs,
          errorCode,
          now,
        ),
    ]);
  }

  async completeGeneration(input: SettlementInput): Promise<{
    balance: number;
    chartId: string;
    opaqueId: string;
  }> {
    const reservation = await this.db
      .prepare(
        `SELECT id, amount FROM credit_reservations
         WHERE request_id = ? AND account_id = ? AND status = 'reserved' AND expires_at > ?`,
      )
      .bind(input.reservationRequestId, input.accountId, this.now())
      .first<{ id: string; amount: number }>();
    if (!reservation) throw new Error('Reservation is not active');
    if (input.actualCredits > reservation.amount) {
      await this.releaseGeneration(
        input.accountId,
        input.reservationRequestId,
        input.usage,
        'GENERATION_FAILED',
      );
      throw new Error('Actual credits exceeds reservation');
    }
    if (!Number.isInteger(input.actualCredits) || input.actualCredits < 0) {
      throw new RangeError('Invalid actual credit charge');
    }
    const now = this.now();
    const results = await this.db.batch([
      this.db
        .prepare(
          `INSERT INTO charts
             (id, opaque_id, account_id, chart_spec_json, card_json, theme_json, created_at)
           SELECT ?, ?, ?, ?, ?, ?, ?
           FROM credit_reservations r JOIN accounts a ON a.id = r.account_id
           WHERE r.id = ? AND r.request_id = ? AND r.account_id = ? AND r.status = 'reserved'
             AND r.expires_at > ?
             AND r.amount >= ? AND a.credits >= 0 AND a.reserved_credits >= r.amount
             AND a.credits - a.reserved_credits >= 0`,
        )
        .bind(
          input.chart.id,
          input.chart.opaqueId,
          input.accountId,
          JSON.stringify(input.chart.spec),
          JSON.stringify(input.chart.card),
          input.chart.theme === null ? null : JSON.stringify(input.chart.theme),
          now,
          reservation.id,
          input.reservationRequestId,
          input.accountId,
          now,
          input.actualCredits,
        ),
      this.db
        .prepare(
          `UPDATE accounts
           SET credits = credits - ?, reserved_credits = reserved_credits - ?, updated_at = ?
           WHERE id = ? AND reserved_credits >= ?
             AND EXISTS (SELECT 1 FROM charts WHERE id = ?)`,
        )
        .bind(
          input.actualCredits,
          reservation.amount,
          now,
          input.accountId,
          reservation.amount,
          input.chart.id,
        ),
      this.db
        .prepare(
          `UPDATE credit_reservations SET status = 'settled', settled_at = ?
           WHERE id = ? AND status = 'reserved'
             AND EXISTS (SELECT 1 FROM charts WHERE id = ?)`,
        )
        .bind(now, reservation.id, input.chart.id),
      this.db
        .prepare(
          `INSERT INTO credit_ledger
             (id, account_id, delta, reason, reference, balance_after, created_at)
           SELECT ?, id, ?, 'generation', ?, credits, ? FROM accounts
           WHERE id = ? AND EXISTS (SELECT 1 FROM charts WHERE id = ?)`,
        )
        .bind(
          this.randomId(),
          -input.actualCredits,
          `generation:${input.reservationRequestId}`,
          now,
          input.accountId,
          input.chart.id,
        ),
      this.db
        .prepare(
          `INSERT INTO usage_events
             (id, request_id, account_id, chart_id, mode, input_tokens, output_tokens,
              weighted_tokens, credits_charged, duration_ms, status, error_code, created_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'succeeded', NULL, ?
           FROM charts WHERE id = ?`,
        )
        .bind(
          this.randomId(),
          input.reservationRequestId,
          input.accountId,
          input.chart.id,
          input.usage.mode,
          input.usage.inputTokens,
          input.usage.outputTokens,
          input.usage.weightedTokens,
          input.actualCredits,
          input.usage.durationMs,
          now,
          input.chart.id,
        ),
      this.db
        .prepare(
          `SELECT a.credits AS balance, c.id AS chart_id, c.opaque_id
           FROM accounts a
           JOIN charts c ON c.account_id = a.id
           JOIN credit_reservations r ON r.account_id = a.id
           WHERE a.id = ? AND c.id = ? AND r.id = ? AND r.status = 'settled'`,
        )
        .bind(input.accountId, input.chart.id, reservation.id),
    ]);
    const completion = results.at(-1)?.results[0] as
      { balance: number; chart_id: string; opaque_id: string } | undefined;
    if (!completion) {
      await this.releaseGeneration(
        input.accountId,
        input.reservationRequestId,
        input.usage,
        'GENERATION_FAILED',
      );
      throw new Error('Settlement authorization failed');
    }
    return {
      balance: completion.balance,
      chartId: completion.chart_id,
      opaqueId: completion.opaque_id,
    };
  }

  async getChartForAccount(id: string, accountId: string): Promise<StoredChart | null> {
    const row = await this.db
      .prepare(
        `SELECT id, opaque_id, account_id, chart_spec_json, card_json, theme_json, created_at
         FROM charts WHERE id = ? AND account_id = ? AND deleted_at IS NULL`,
      )
      .bind(id, accountId)
      .first<ChartRow>();
    return row ? chartFromRow(row) : null;
  }

  async getPublicChart(opaqueId: string): Promise<StoredChart | null> {
    const row = await this.db
      .prepare(
        `SELECT id, opaque_id, account_id, chart_spec_json, card_json, theme_json, created_at
         FROM charts WHERE opaque_id = ? AND deleted_at IS NULL`,
      )
      .bind(opaqueId)
      .first<ChartRow>();
    return row ? chartFromRow(row) : null;
  }

  async deleteChart(id: string, accountId: string): Promise<boolean> {
    const result = await this.db
      .prepare(
        `UPDATE charts
         SET chart_spec_json = '{}', card_json = '{}', theme_json = NULL, deleted_at = ?
         WHERE id = ? AND account_id = ? AND deleted_at IS NULL`,
      )
      .bind(this.now(), id, accountId)
      .run();
    return result.meta.changes === 1;
  }

  async getUsage(accountId: string): Promise<{
    credits: number;
    reservedCredits: number;
    totalCreditsCharged: number;
    generations: number;
  } | null> {
    const row = await this.db
      .prepare(
        `SELECT a.credits, a.reserved_credits,
                COALESCE(SUM(u.credits_charged), 0) AS total_credits_charged,
                COUNT(u.id) AS generations
         FROM accounts a LEFT JOIN usage_events u ON u.account_id = a.id
         WHERE a.id = ? GROUP BY a.id`,
      )
      .bind(accountId)
      .first<{
        credits: number;
        reserved_credits: number;
        total_credits_charged: number;
        generations: number;
      }>();
    return row
      ? {
          credits: row.credits,
          reservedCredits: row.reserved_credits,
          totalCreditsCharged: row.total_credits_charged,
          generations: row.generations,
        }
      : null;
  }

  async creditPack(input: {
    eventId: string;
    payloadHash: string;
    externalOrderId: string;
    clerkUserId: string;
    variantId: string;
    credits: number;
    totalAmount: number;
  }): Promise<OrderMutationResult> {
    const existingEvent = await this.db
      .prepare('SELECT 1 AS found FROM webhook_events WHERE external_event_id = ?')
      .bind(input.eventId)
      .first<{ found: number }>();
    const account = await this.getAccountByClerkUserId(input.clerkUserId);
    if (!account) throw new Error('Webhook account not found');
    if (existingEvent) return { duplicate: true, balance: account.credits };
    const now = this.now();
    try {
      await this.db.batch([
        this.db
          .prepare(
            `INSERT INTO webhook_events
               (id, external_event_id, event_name, payload_hash, status, created_at)
             VALUES (?, ?, 'order_created', ?, 'processed', ?)`,
          )
          .bind(this.randomId(), input.eventId, input.payloadHash, now),
        this.db
          .prepare(
            `INSERT INTO orders
               (id, external_order_id, account_id, variant_id, credits, total_amount,
                refunded_amount, refunded_credits, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 0, 0, 'paid', ?)`,
          )
          .bind(
            this.randomId(),
            input.externalOrderId,
            account.id,
            input.variantId,
            input.credits,
            input.totalAmount,
            now,
          ),
        this.db
          .prepare('UPDATE accounts SET credits = credits + ?, updated_at = ? WHERE id = ?')
          .bind(input.credits, now, account.id),
        this.db
          .prepare(
            `INSERT INTO credit_ledger
               (id, account_id, delta, reason, reference, balance_after, created_at)
             SELECT ?, id, ?, 'purchase', ?, credits, ? FROM accounts WHERE id = ?`,
          )
          .bind(
            this.randomId(),
            input.credits,
            `order:${input.externalOrderId}:credit`,
            now,
            account.id,
          ),
      ]);
    } catch (error) {
      const duplicate = await this.db
        .prepare('SELECT 1 AS found FROM webhook_events WHERE external_event_id = ?')
        .bind(input.eventId)
        .first<{ found: number }>();
      if (!duplicate) throw error;
    }
    const updated = await this.getAccount(account.id);
    if (!updated) throw new Error('Webhook account disappeared');
    return { duplicate: false, balance: updated.credits };
  }

  async reversePack(input: {
    eventId: string;
    eventName: string;
    payloadHash: string;
    externalOrderId: string;
    clerkUserId: string;
    cumulativeRefundedAmount: number;
  }): Promise<OrderMutationResult> {
    const account = await this.getAccountByClerkUserId(input.clerkUserId);
    if (!account) throw new Error('Webhook account not found');
    const existingEvent = await this.db
      .prepare('SELECT 1 AS found FROM webhook_events WHERE external_event_id = ?')
      .bind(input.eventId)
      .first<{ found: number }>();
    if (existingEvent) return { duplicate: true, balance: account.credits };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const order = await this.db
        .prepare(
          `SELECT id, credits, total_amount, refunded_amount, refunded_credits, status
           FROM orders WHERE external_order_id = ? AND account_id = ?`,
        )
        .bind(input.externalOrderId, account.id)
        .first<{
          id: string;
          credits: number;
          total_amount: number;
          refunded_amount: number;
          refunded_credits: number;
          status: 'paid' | 'reversed';
        }>();
      if (!order) throw new Error('Webhook order not found');
      const refundedAmount = Math.min(input.cumulativeRefundedAmount, order.total_amount);
      const targetCredits =
        refundedAmount >= order.total_amount
          ? order.credits
          : Number((BigInt(refundedAmount) * BigInt(order.credits)) / BigInt(order.total_amount));
      const now = this.now();
      if (refundedAmount <= order.refunded_amount && targetCredits <= order.refunded_credits) {
        await this.db
          .prepare(
            `INSERT OR IGNORE INTO webhook_events
               (id, external_event_id, event_name, payload_hash, status, created_at)
             VALUES (?, ?, ?, ?, 'duplicate_refund', ?)`,
          )
          .bind(this.randomId(), input.eventId, input.eventName, input.payloadHash, now)
          .run();
        const current = await this.getAccount(account.id);
        if (!current) throw new Error('Webhook account disappeared');
        return { duplicate: true, balance: current.credits };
      }
      const delta = targetCredits - order.refunded_credits;
      const nextStatus = targetCredits === order.credits ? 'reversed' : 'paid';
      const statements: D1PreparedStatement[] = [
        this.db
          .prepare(
            `UPDATE accounts SET credits = credits - ?, updated_at = ?
             WHERE id = ? AND EXISTS (
               SELECT 1 FROM orders
               WHERE id = ? AND refunded_amount = ? AND refunded_credits = ?
             )`,
          )
          .bind(delta, now, account.id, order.id, order.refunded_amount, order.refunded_credits),
        this.db
          .prepare(
            `UPDATE orders
             SET refunded_amount = ?, refunded_credits = ?, status = ?,
                 reversed_at = CASE WHEN ? = 'reversed' THEN ? ELSE NULL END
             WHERE id = ? AND refunded_amount = ? AND refunded_credits = ?`,
          )
          .bind(
            refundedAmount,
            targetCredits,
            nextStatus,
            nextStatus,
            now,
            order.id,
            order.refunded_amount,
            order.refunded_credits,
          ),
      ];
      if (delta > 0) {
        statements.push(
          this.db
            .prepare(
              `INSERT INTO credit_ledger
                 (id, account_id, delta, reason, reference, balance_after, created_at)
               SELECT ?, id, ?, 'reversal', ?, credits, ? FROM accounts
               WHERE id = ? AND EXISTS (
                 SELECT 1 FROM orders WHERE id = ? AND refunded_credits = ?
               )`,
            )
            .bind(
              this.randomId(),
              -delta,
              `order:${input.externalOrderId}:refund:${refundedAmount}`,
              now,
              account.id,
              order.id,
              targetCredits,
            ),
        );
      }
      statements.push(
        this.db
          .prepare(
            `INSERT INTO webhook_events
               (id, external_event_id, event_name, payload_hash, status, created_at)
             SELECT ?, ?, ?, ?, 'processed', ? FROM orders
             WHERE id = ? AND refunded_amount = ? AND refunded_credits = ?`,
          )
          .bind(
            this.randomId(),
            input.eventId,
            input.eventName,
            input.payloadHash,
            now,
            order.id,
            refundedAmount,
            targetCredits,
          ),
      );
      try {
        await this.db.batch(statements);
      } catch (error) {
        const duplicate = await this.db
          .prepare('SELECT 1 AS found FROM webhook_events WHERE external_event_id = ?')
          .bind(input.eventId)
          .first<{ found: number }>();
        if (!duplicate) throw error;
      }
      const processed = await this.db
        .prepare('SELECT 1 AS found FROM webhook_events WHERE external_event_id = ?')
        .bind(input.eventId)
        .first<{ found: number }>();
      if (processed) {
        const updated = await this.getAccount(account.id);
        if (!updated) throw new Error('Webhook account disappeared');
        return { duplicate: false, balance: updated.credits };
      }
    }
    throw new Error('Concurrent refund update did not settle');
  }
}
