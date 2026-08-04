import { z } from 'zod';

import { sha256Hex } from './auth';
import type { Bindings } from './app';
import type { D1Repository, OrderMutationResult } from './repository';

const payloadSchema = z.strictObject({
  meta: z
    .object({
      event_name: z.string().min(1),
      custom_data: z.object({ clerk_user_id: z.string().min(1) }),
    })
    .passthrough(),
  data: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String),
      attributes: z
        .object({
          total: z.number().int().positive().optional(),
          refunded_amount: z.number().int().nonnegative().optional(),
          first_order_item: z
            .object({ variant_id: z.union([z.string(), z.number()]).transform(String) })
            .passthrough()
            .optional(),
        })
        .passthrough(),
    })
    .passthrough(),
});

function decodeHex(value: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]+$/.test(value) || value.length % 2 !== 0) return null;
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

export async function verifyLemonSignature(
  rawBody: string,
  signature: string,
  secret: string,
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const expected = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody)),
  );
  const received = decodeHex(signature);
  let difference = expected.length ^ (received?.length ?? 0);
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected[index]! ^ (received?.[index] ?? 0);
  }
  return difference === 0;
}

export async function processLemonWebhook(
  repository: D1Repository,
  bindings: Bindings,
  rawBody: string,
): Promise<OrderMutationResult> {
  const payload = payloadSchema.parse(JSON.parse(rawBody) as unknown);
  const eventName = payload.meta.event_name;
  const externalOrderId = payload.data.id;
  const payloadHash = await sha256Hex(rawBody);
  const clerkUserId = payload.meta.custom_data.clerk_user_id;
  if (eventName === 'order_created') {
    const variantId = payload.data.attributes.first_order_item?.variant_id;
    const totalAmount = payload.data.attributes.total;
    const credits =
      variantId === bindings.LEMON_VARIANT_1000
        ? 1_000
        : variantId === bindings.LEMON_VARIANT_4000
          ? 4_000
          : variantId === bindings.LEMON_VARIANT_12000
            ? 12_000
            : null;
    if (credits === null || !variantId || totalAmount === undefined) {
      throw new Error('Invalid Lemon Squeezy order');
    }
    return repository.creditPack({
      eventId: `${eventName}:${externalOrderId}`,
      payloadHash,
      externalOrderId,
      clerkUserId,
      variantId,
      credits,
      totalAmount,
    });
  }
  if (['order_refunded', 'order_chargeback', 'order_reversed'].includes(eventName)) {
    const refundedAmount = payload.data.attributes.refunded_amount;
    if (refundedAmount === undefined) throw new Error('Refund amount is required');
    return repository.reversePack({
      eventId: `${eventName}:${externalOrderId}:${refundedAmount}`,
      eventName,
      payloadHash,
      externalOrderId,
      clerkUserId,
      cumulativeRefundedAmount: refundedAmount,
    });
  }
  throw new Error('Unsupported Lemon Squeezy event');
}
