import { z } from 'zod';

import { modeSchema, type Mode } from './api.js';
import { MAX_DATASET_BYTES } from './dataset.js';

export const TOKENS_PER_CREDIT_BLOCK = 8_192;
export const MODE_CREDIT_MULTIPLIERS = Object.freeze({ flash: 1, pro: 4 } as const);

export const successfulCallTokenUsageSchema = z.strictObject({
  inputTokens: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  outputTokens: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});

export const successfulCallTokenUsagesSchema = z.array(successfulCallTokenUsageSchema).max(3);

export type SuccessfulCallTokenUsage = z.infer<typeof successfulCallTokenUsageSchema>;

function usageTotals(calls: readonly SuccessfulCallTokenUsage[]): {
  totalInputTokens: number;
  totalOutputTokens: number;
} {
  const parsed = successfulCallTokenUsagesSchema.parse(calls);
  const totals = parsed.reduce(
    (current, call) => ({
      totalInputTokens: current.totalInputTokens + call.inputTokens,
      totalOutputTokens: current.totalOutputTokens + call.outputTokens,
    }),
    { totalInputTokens: 0, totalOutputTokens: 0 },
  );
  if (
    !Number.isSafeInteger(totals.totalInputTokens) ||
    !Number.isSafeInteger(totals.totalOutputTokens)
  ) {
    throw new RangeError('Token totals exceed the safe integer range');
  }
  return totals;
}

export function calculateWeightedTokens(calls: readonly SuccessfulCallTokenUsage[]): number {
  const { totalInputTokens, totalOutputTokens } = usageTotals(calls);
  const weightedTokens = totalInputTokens + 2 * totalOutputTokens;
  if (!Number.isSafeInteger(weightedTokens))
    throw new RangeError('Weighted tokens exceed the safe integer range');
  return weightedTokens;
}

export function calculateCreditCharge(
  mode: Mode,
  calls: readonly SuccessfulCallTokenUsage[],
): number {
  const parsedMode = modeSchema.parse(mode);
  const weightedTokens = calculateWeightedTokens(calls);
  if (weightedTokens === 0) return 0;
  return Math.ceil(weightedTokens / TOKENS_PER_CREDIT_BLOCK) * MODE_CREDIT_MULTIPLIERS[parsedMode];
}

/**
 * Reservation uses three bytes per estimated input token (more conservative than the usual
 * four-byte heuristic), reserves bounded output for plan/card/repair calls, and includes prior
 * generated output in follow-up call context. It is only a hold; billing releases unused credits.
 */
export const CREDIT_RESERVATION_POLICY = Object.freeze({
  maximumCalls: 3,
  estimatedBytesPerInputToken: 3,
  calls: Object.freeze([
    Object.freeze({
      name: 'plan',
      inputOverheadTokens: 1_024,
      contextTokens: 0,
      outputTokens: 4_096,
    }),
    Object.freeze({
      name: 'card',
      inputOverheadTokens: 768,
      contextTokens: 4_096,
      outputTokens: 2_048,
    }),
    Object.freeze({
      name: 'repair',
      inputOverheadTokens: 1_536,
      contextTokens: 4_096,
      outputTokens: 4_096,
    }),
  ]),
} as const);

export interface CreditReservationEstimate {
  readonly credits: number;
  readonly weightedTokens: number;
  readonly estimatedInputTokensPerCall: number;
  readonly maximumCalls: number;
}

export function estimateCreditReservationDetails(
  mode: Mode,
  inputByteSize: number,
): CreditReservationEstimate {
  const parsedMode = modeSchema.parse(mode);
  if (!Number.isInteger(inputByteSize) || inputByteSize < 0 || inputByteSize > MAX_DATASET_BYTES) {
    throw new RangeError(
      `Reservation input bytes must be an integer from 0 to ${MAX_DATASET_BYTES}`,
    );
  }
  const estimatedInputTokensPerCall = Math.ceil(
    inputByteSize / CREDIT_RESERVATION_POLICY.estimatedBytesPerInputToken,
  );
  const calls = CREDIT_RESERVATION_POLICY.calls.map((call) => ({
    inputTokens: estimatedInputTokensPerCall + call.inputOverheadTokens + call.contextTokens,
    outputTokens: call.outputTokens,
  }));
  const weightedTokens = calculateWeightedTokens(calls);
  const credits =
    Math.ceil(weightedTokens / TOKENS_PER_CREDIT_BLOCK) * MODE_CREDIT_MULTIPLIERS[parsedMode];
  return {
    credits,
    weightedTokens,
    estimatedInputTokensPerCall,
    maximumCalls: CREDIT_RESERVATION_POLICY.maximumCalls,
  };
}

export function estimateCreditReservation(mode: Mode, inputByteSize: number): number {
  return estimateCreditReservationDetails(mode, inputByteSize).credits;
}
