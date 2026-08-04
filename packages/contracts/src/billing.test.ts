import { describe, expect, it } from 'vitest';

import * as publicContracts from './index';

const contracts = publicContracts as Record<string, unknown>;
const calculateWeightedTokens = contracts.calculateWeightedTokens as (
  calls: { inputTokens: number; outputTokens: number }[],
) => number;
const calculateCreditCharge = contracts.calculateCreditCharge as (
  mode: 'flash' | 'pro',
  calls: { inputTokens: number; outputTokens: number }[],
) => number;
const estimateCreditReservation = contracts.estimateCreditReservation as (
  mode: 'flash' | 'pro',
  inputByteSize: number,
) => number;

describe('billing usage math', () => {
  it('weights output tokens twice across every successful call including repair', () => {
    const calls = [
      { inputTokens: 1_000, outputTokens: 500 },
      { inputTokens: 200, outputTokens: 100 },
      { inputTokens: 300, outputTokens: 50 },
    ];
    expect(calculateWeightedTokens(calls)).toBe(2_800);
  });

  it('charges zero only for zero usage and rounds each request up at exact boundaries', () => {
    expect(calculateCreditCharge('flash', [])).toBe(0);
    expect(calculateCreditCharge('flash', [{ inputTokens: 0, outputTokens: 0 }])).toBe(0);
    expect(calculateCreditCharge('flash', [{ inputTokens: 1, outputTokens: 0 }])).toBe(1);
    expect(calculateCreditCharge('flash', [{ inputTokens: 0, outputTokens: 4_096 }])).toBe(1);
    expect(calculateCreditCharge('flash', [{ inputTokens: 1, outputTokens: 4_096 }])).toBe(2);
  });

  it('applies the four-credit pro multiplier after rounding token blocks', () => {
    const calls = [{ inputTokens: 8_193, outputTokens: 0 }];
    expect(calculateCreditCharge('flash', calls)).toBe(2);
    expect(calculateCreditCharge('pro', calls)).toBe(8);
  });

  it('rejects negative, fractional, or nonfinite token counts', () => {
    expect(() => calculateWeightedTokens([{ inputTokens: -1, outputTokens: 0 }])).toThrow();
    expect(() => calculateWeightedTokens([{ inputTokens: 1.5, outputTokens: 0 }])).toThrow();
    expect(() => calculateWeightedTokens([{ inputTokens: Infinity, outputTokens: 0 }])).toThrow();
  });
});

describe('credit reservation policy', () => {
  it('exports a bounded three-call plan/card/repair policy', () => {
    expect(contracts.CREDIT_RESERVATION_POLICY).toMatchObject({
      maximumCalls: 3,
      estimatedBytesPerInputToken: 3,
      calls: [{ name: 'plan' }, { name: 'card' }, { name: 'repair' }],
    });
  });

  it('is deterministic, conservative, and mode-aware', () => {
    const first = estimateCreditReservation('flash', 32_000);
    expect(estimateCreditReservation('flash', 32_000)).toBe(first);
    expect(first).toBeGreaterThan(0);
    expect(estimateCreditReservation('flash', 64_000)).toBeGreaterThanOrEqual(first);
    expect(estimateCreditReservation('pro', 32_000)).toBe(first * 4);
  });

  it('accepts expanded generation inputs above the raw dataset cap', () => {
    expect(estimateCreditReservation('flash', 450_000)).toBeGreaterThan(
      estimateCreditReservation('flash', 128 * 1_024),
    );
  });

  it('rejects invalid reservation input sizes', () => {
    expect(() => estimateCreditReservation('flash', -1)).toThrow();
    expect(() => estimateCreditReservation('flash', 1.5)).toThrow();
    expect(() => estimateCreditReservation('flash', Number.POSITIVE_INFINITY)).toThrow();
  });
});
