import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

import {
  MAX_DATASET_BYTES,
  MAX_DATASET_COLUMNS,
  MAX_DATASET_ROWS,
  inputDataSchema,
} from '@plotlume/contracts';
import {
  normalizeJsonRowsWithLimits,
  type DatasetRow,
} from '../packages/contracts/src/dataset-json-normalization.ts';

export interface WorkerCpuProfile {
  readonly name: 'full' | 'fallback';
  readonly maxBytes: number;
  readonly rowCount: number;
}

export const WORKER_CPU_BUDGET_MS = 8;
export const FULL_WORKER_PROFILE: WorkerCpuProfile = Object.freeze({
  name: 'full',
  maxBytes: 256 * 1_024,
  rowCount: 2_000,
});
export const FALLBACK_WORKER_PROFILE: WorkerCpuProfile = Object.freeze({
  name: 'fallback',
  maxBytes: 128 * 1_024,
  rowCount: 1_000,
});

export interface WorkerCpuMeasurement {
  readonly profile: WorkerCpuProfile;
  readonly p95Ms: number;
}

export type WorkerCpuDecision =
  | { readonly status: 'selected'; readonly selected: WorkerCpuProfile }
  | { readonly status: 'blocked' };

export interface WorkerCpuComparison {
  readonly measurements: readonly [WorkerCpuMeasurement, WorkerCpuMeasurement];
  readonly decision: WorkerCpuDecision;
}

export function createBenchmarkInput(profile: WorkerCpuProfile): {
  readonly input: { format: 'json'; rows: DatasetRow[] };
  readonly rows: DatasetRow[];
  readonly byteSize: number;
} {
  const rows: DatasetRow[] = Array.from({ length: profile.rowCount }, (_, index) => ({
    index,
    category: `category-${index % 20}`,
    value: (index * 17) % 10_000,
    payload: '',
  }));
  const encoder = new TextEncoder();
  const baseSize = encoder.encode(JSON.stringify(rows)).byteLength;
  if (baseSize > profile.maxBytes) throw new Error(`${profile.name} benchmark base exceeds limit`);

  let remaining = profile.maxBytes - baseSize;
  const perRow = Math.floor(remaining / rows.length);
  let remainder = remaining % rows.length;
  for (const row of rows) {
    const fill = perRow + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    row['payload'] = 'x'.repeat(fill);
    remaining -= fill;
  }
  if (remaining !== 0) throw new Error('benchmark fixture sizing drifted');
  const byteSize = encoder.encode(JSON.stringify(rows)).byteLength;
  if (byteSize !== profile.maxBytes) throw new Error('benchmark fixture is not exact-sized');
  return { input: { format: 'json', rows }, rows, byteSize };
}

export function percentile95(samples: readonly number[]): number {
  if (samples.length === 0) throw new RangeError('p95 requires at least one sample');
  const sorted = [...samples].sort((left, right) => left - right);
  return sorted[Math.ceil(sorted.length * 0.95) - 1]!;
}

export function measureWorkerCpuP95(
  profile: WorkerCpuProfile,
  options: { samples?: number; batchSize?: number; warmups?: number } = {},
): number {
  const fixture = createBenchmarkInput(profile);
  const samples = options.samples ?? 31;
  const batchSize = options.batchSize ?? 10;
  const warmups = options.warmups ?? 10;
  const normalize = () => {
    const parsed = inputDataSchema.safeParse(fixture.input);
    if (!parsed.success || parsed.data.format !== 'json') {
      throw new Error('Deterministic benchmark fixture failed structural validation');
    }
    return normalizeJsonRowsWithLimits(
      parsed.data.rows,
      {
        maxBytes: profile.maxBytes,
        maxRows: profile.rowCount,
        maxColumns: MAX_DATASET_COLUMNS,
      },
      (message) => {
        throw new Error(message);
      },
    );
  };
  for (let index = 0; index < warmups; index += 1) normalize();

  const timings: number[] = [];
  for (let sample = 0; sample < samples; sample += 1) {
    const started = performance.now();
    for (let run = 0; run < batchSize; run += 1) normalize();
    timings.push((performance.now() - started) / batchSize);
  }
  return percentile95(timings);
}

export function selectWorkerCpuProfile(
  measure: (profile: WorkerCpuProfile) => number = measureWorkerCpuP95,
): {
  readonly selected: WorkerCpuProfile;
  readonly measurements: ReadonlyArray<{ profile: WorkerCpuProfile; p95Ms: number }>;
} {
  const fullP95 = measure(FULL_WORKER_PROFILE);
  const fallbackP95 = measure(FALLBACK_WORKER_PROFILE);
  const measurements = [
    { profile: FULL_WORKER_PROFILE, p95Ms: fullP95 },
    { profile: FALLBACK_WORKER_PROFILE, p95Ms: fallbackP95 },
  ] as const;
  if (fullP95 <= WORKER_CPU_BUDGET_MS) {
    return {
      selected: FULL_WORKER_PROFILE,
      measurements,
    };
  }
  if (fallbackP95 > WORKER_CPU_BUDGET_MS) {
    throw new Error(
      `Worker CPU p95 exceeded ${WORKER_CPU_BUDGET_MS} ms for both the full profile and required 128 KiB/1,000-row fallback`,
    );
  }
  return {
    selected: FALLBACK_WORKER_PROFILE,
    measurements,
  };
}

export function compareWorkerCpuProfiles(
  options: { samples?: number; batchSize?: number; warmups?: number } = {},
): WorkerCpuComparison {
  const measurements = [
    { profile: FULL_WORKER_PROFILE, p95Ms: measureWorkerCpuP95(FULL_WORKER_PROFILE, options) },
    {
      profile: FALLBACK_WORKER_PROFILE,
      p95Ms: measureWorkerCpuP95(FALLBACK_WORKER_PROFILE, options),
    },
  ] as const;
  const [full, fallback] = measurements;
  const decision: WorkerCpuDecision =
    full.p95Ms <= WORKER_CPU_BUDGET_MS
      ? { status: 'selected', selected: FULL_WORKER_PROFILE }
      : fallback.p95Ms <= WORKER_CPU_BUDGET_MS
        ? { status: 'selected', selected: FALLBACK_WORKER_PROFILE }
        : { status: 'blocked' };
  return { measurements, decision };
}

export function enforcedWorkerCpuProfile(): WorkerCpuProfile {
  const profile = [FULL_WORKER_PROFILE, FALLBACK_WORKER_PROFILE].find(
    (candidate) =>
      candidate.maxBytes === MAX_DATASET_BYTES && candidate.rowCount === MAX_DATASET_ROWS,
  );
  if (!profile) {
    throw new Error(
      `Exported dataset limits ${MAX_DATASET_BYTES} bytes/${MAX_DATASET_ROWS} rows do not match a reviewed CPU profile`,
    );
  }
  return profile;
}

export function gateEnforcedWorkerCpuProfile(
  measure: (profile: WorkerCpuProfile) => number = measureWorkerCpuP95,
): { readonly selected: WorkerCpuProfile; readonly p95Ms: number } {
  const selected = enforcedWorkerCpuProfile();
  const p95Ms = measure(selected);
  if (p95Ms > WORKER_CPU_BUDGET_MS) {
    throw new Error(
      `Enforced ${selected.maxBytes}-byte/${selected.rowCount}-row profile measured ${p95Ms.toFixed(3)} ms p95, over the ${WORKER_CPU_BUDGET_MS} ms budget`,
    );
  }
  return { selected, p95Ms };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const serializedMeasurement = ({ profile, p95Ms }: WorkerCpuMeasurement) => ({
    profile: profile.name,
    maxBytes: profile.maxBytes,
    rowCount: profile.rowCount,
    p95Ms: Number(p95Ms.toFixed(3)),
  });
  if (process.argv.slice(2).includes('--compare')) {
    const comparison = compareWorkerCpuProfiles();
    process.stdout.write(
      `${JSON.stringify({
        mode: 'compare',
        budgetMs: WORKER_CPU_BUDGET_MS,
        decision:
          comparison.decision.status === 'selected'
            ? { status: 'selected', profile: comparison.decision.selected.name }
            : comparison.decision,
        measurements: comparison.measurements.map(serializedMeasurement),
      })}\n`,
    );
    if (comparison.decision.status === 'blocked') process.exitCode = 1;
  } else {
    const result = gateEnforcedWorkerCpuProfile();
    process.stdout.write(
      `${JSON.stringify({
        mode: 'enforced',
        budgetMs: WORKER_CPU_BUDGET_MS,
        selectedProfile: result.selected,
        measurement: serializedMeasurement({ profile: result.selected, p95Ms: result.p95Ms }),
      })}\n`,
    );
  }
}
