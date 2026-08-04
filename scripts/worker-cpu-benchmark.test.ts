import { describe, expect, it } from 'vitest';

import * as benchmarkModule from './worker-cpu-benchmark';
import {
  FALLBACK_WORKER_PROFILE,
  FULL_WORKER_PROFILE,
  createBenchmarkInput,
  enforcedWorkerCpuProfile,
  gateEnforcedWorkerCpuProfile,
  measureWorkerCpuP95,
  percentile95,
  selectWorkerCpuProfile,
} from './worker-cpu-benchmark';

const compareWorkerCpuProfiles = (
  benchmarkModule as typeof benchmarkModule & {
    compareWorkerCpuProfiles?: (options?: {
      samples?: number;
      batchSize?: number;
      warmups?: number;
    }) => {
      measurements: ReadonlyArray<{ profile: { name: string }; p95Ms: number }>;
      decision: { status: string };
    };
  }
).compareWorkerCpuProfiles;

describe('Worker CPU benchmark gate', () => {
  it('builds deterministic fixtures at the declared byte and row limits', () => {
    const full = createBenchmarkInput(FULL_WORKER_PROFILE);
    const fallback = createBenchmarkInput(FALLBACK_WORKER_PROFILE);
    expect(full.rows).toHaveLength(2_000);
    expect(fallback.rows).toHaveLength(1_000);
    expect(full.byteSize).toBeLessThanOrEqual(256 * 1_024);
    expect(full.byteSize).toBeGreaterThan(255 * 1_024);
    expect(fallback.byteSize).toBeLessThanOrEqual(128 * 1_024);
    expect(fallback.byteSize).toBeGreaterThan(127 * 1_024);
  });

  it('uses a nearest-rank p95 and the required fallback only when full exceeds 8ms', () => {
    expect(percentile95([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(10);
    expect(selectWorkerCpuProfile(() => 7.5).selected).toEqual(FULL_WORKER_PROFILE);
    expect(
      selectWorkerCpuProfile((profile) => (profile === FULL_WORKER_PROFILE ? 8.1 : 7.8)).selected,
    ).toEqual(FALLBACK_WORKER_PROFILE);
    expect(() => selectWorkerCpuProfile(() => 8.1)).toThrow(/128 KiB\/1,000-row fallback/);
  });

  it('gates the exported public/runtime limits rather than a larger candidate fixture', () => {
    expect(enforcedWorkerCpuProfile()).toEqual(FALLBACK_WORKER_PROFILE);
    expect(gateEnforcedWorkerCpuProfile(() => 7.9)).toEqual({
      selected: FALLBACK_WORKER_PROFILE,
      p95Ms: 7.9,
    });
    expect(() => gateEnforcedWorkerCpuProfile(() => 8.1)).toThrow(/over the 8 ms budget/);
  });

  it('really normalizes and compares both legacy and enforced profiles', () => {
    expect(() =>
      measureWorkerCpuP95(FULL_WORKER_PROFILE, { samples: 1, batchSize: 1, warmups: 0 }),
    ).not.toThrow();
    expect(() =>
      measureWorkerCpuP95(FALLBACK_WORKER_PROFILE, { samples: 1, batchSize: 1, warmups: 0 }),
    ).not.toThrow();
    expect(compareWorkerCpuProfiles).toBeTypeOf('function');
    const comparison = compareWorkerCpuProfiles?.({ samples: 1, batchSize: 1, warmups: 0 });
    expect(comparison?.measurements.map(({ profile }) => profile.name)).toEqual([
      'full',
      'fallback',
    ]);
    expect(comparison?.measurements.every(({ p95Ms }) => Number.isFinite(p95Ms))).toBe(true);
    expect(comparison?.decision.status).toMatch(/selected|blocked/);
  });
});
