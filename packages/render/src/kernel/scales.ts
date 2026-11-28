import { extent } from './data.js';
import type { TimeUnit } from './format.js';

/** Scales map data values to pixels. Ranges are [start, end] in pixels and may be reversed. */

export type Range = readonly [number, number];

export interface LinearScale {
  readonly kind: 'linear';
  readonly domain: readonly [number, number];
  readonly range: Range;
  readonly ticks: readonly number[];
  map(value: number): number;
}

export interface LinearScaleOptions {
  /** Include 0 in the domain. Default false. */
  readonly zero?: boolean;
  /** Round the domain out to tick steps. Default true. */
  readonly nice?: boolean;
  /** Target number of ticks. Default 5. */
  readonly tickCount?: number;
  /** Fixed domain minimum (wins over zero and nice). */
  readonly min?: number;
  /** Fixed domain maximum (wins over zero and nice). */
  readonly max?: number;
}

export interface BandScale {
  readonly kind: 'band';
  readonly keys: readonly string[];
  readonly range: Range;
  /** Width of one band in pixels (always positive). */
  readonly bandwidth: number;
  /** Distance between the starts of two neighbouring bands (signed like the range). */
  readonly step: number;
  /** Pixel where the band starts (the lower pixel value). Unknown keys map to the range start. */
  start(key: string): number;
  /** Pixel at the center of the band. */
  center(key: string): number;
}

export interface PointScale {
  readonly kind: 'point';
  readonly keys: readonly string[];
  readonly range: Range;
  /** Distance between neighbouring points. */
  readonly step: number;
  /** Unknown keys map to the range start. */
  map(key: string): number;
}

export interface TimeScale {
  readonly kind: 'time';
  readonly domain: readonly [number, number];
  readonly range: Range;
  /** Tick positions as UTC milliseconds. */
  readonly ticks: readonly number[];
  /** Granularity of the ticks, for formatting. */
  readonly unit: TimeUnit;
  map(ms: number): number;
}

function tickStep(span: number, count: number): number {
  const raw = span / Math.max(1, count);
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const error = raw / power;
  const factor = error >= 7.5 ? 10 : error >= 3.5 ? 5 : error >= 1.5 ? 2 : 1;
  return factor * power;
}

function roundTick(value: number, step: number): number {
  const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  return Number(value.toFixed(Math.min(decimals, 12)));
}

/** Nice bounds and ticks covering [min, max] with about `count` ticks. */
export function niceTicks(
  min: number,
  max: number,
  count = 5,
): { min: number; max: number; ticks: number[] } {
  if (min === max) {
    const pad = min === 0 ? 1 : Math.abs(min) * 0.1;
    min -= pad;
    max += pad;
  }
  const step = tickStep(max - min, count);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = lo; value <= hi + step / 2; value += step) ticks.push(roundTick(value, step));
  return { min: roundTick(lo, step), max: roundTick(hi, step), ticks };
}

export function linearScale(
  values: readonly number[],
  range: Range,
  options: LinearScaleOptions = {},
): LinearScale {
  let [min, max] = extent(values);
  if (options.zero) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  const count = options.tickCount ?? 5;
  let ticks: number[];
  if (options.nice ?? true) {
    const nice = niceTicks(options.min ?? min, options.max ?? max, count);
    min = options.min ?? nice.min;
    max = options.max ?? nice.max;
    ticks = nice.ticks.filter((tick) => tick >= min - 1e-9 && tick <= max + 1e-9);
  } else {
    min = options.min ?? min;
    max = options.max ?? max;
    if (min === max) max = min + 1;
    ticks = niceTicks(min, max, count).ticks.filter(
      (tick) => tick >= min - 1e-9 && tick <= max + 1e-9,
    );
  }
  const [r0, r1] = range;
  const span = max - min;
  return {
    kind: 'linear',
    domain: [min, max],
    range,
    ticks,
    map: (value) => r0 + ((value - min) / span) * (r1 - r0),
  };
}

/** Square-root scale for circle radii: 0 → range[0], the largest value → range[1]. */
export function sqrtScale(values: readonly number[], range: Range): (value: number) => number {
  const max = Math.max(0, ...values.map((value) => Math.abs(value)));
  const [r0, r1] = range;
  return (value) => (max === 0 ? r0 : r0 + Math.sqrt(Math.abs(value) / max) * (r1 - r0));
}

/** Bands with `padding`: the share of the step left empty between bands and at both ends. */
export function bandScale(keys: readonly string[], range: Range, padding = 0.24): BandScale {
  const [r0, r1] = range;
  const n = Math.max(1, keys.length);
  const step = (r1 - r0) / (n + padding);
  const bandwidth = Math.abs(step) * (1 - padding);
  const index = new Map(keys.map((key, i) => [key, i]));
  const start = (key: string): number => {
    const i = index.get(key) ?? 0;
    const a = r0 + step * padding + step * i;
    const b = a + (step > 0 ? bandwidth : -bandwidth);
    return Math.min(a, b);
  };
  return {
    kind: 'band',
    keys,
    range,
    bandwidth,
    step,
    start,
    center: (key) => start(key) + bandwidth / 2,
  };
}

/** Evenly spaced points; the first key sits at range[0], the last at range[1]. One key sits in the middle. */
export function pointScale(keys: readonly string[], range: Range): PointScale {
  const [r0, r1] = range;
  const index = new Map(keys.map((key, i) => [key, i]));
  const step = keys.length > 1 ? (r1 - r0) / (keys.length - 1) : 0;
  return {
    kind: 'point',
    keys,
    range,
    step,
    map: (key) => (keys.length === 1 ? (r0 + r1) / 2 : r0 + step * (index.get(key) ?? 0)),
  };
}

const DAY = 86_400_000;

function addMonths(ms: number, months: number): number {
  const date = new Date(ms);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1);
}

/** Time scale with calendar ticks (days, weeks, months, quarters or years), about `tickCount` of them. */
export function timeScale(values: readonly number[], range: Range, tickCount = 6): TimeScale {
  let [min, max] = extent(values);
  if (min === max) {
    min -= DAY;
    max += DAY;
  }
  const spanDays = (max - min) / DAY;
  const candidates: readonly (readonly [TimeUnit, number, number, number])[] = [
    ['day', 1, 0, 1],
    ['day', 1, 0, 2],
    ['week', 7, 0, 1],
    ['week', 7, 0, 2],
    ['month', 30.44, 1, 1],
    ['month', 30.44, 1, 2],
    ['quarter', 91.31, 3, 1],
    ['quarter', 91.31, 3, 2],
    ...[1, 2, 5, 10, 25, 50, 100].map((multiple) => ['year', 365.25, 12, multiple] as const),
  ];
  const choice =
    candidates.find(([, days, , multiple]) => spanDays / (days * multiple) <= tickCount) ??
    candidates[candidates.length - 1]!;
  const [unit, days, months, multiple] = choice;
  const ticks: number[] = [];
  if (months === 0) {
    const step = days * multiple * DAY;
    for (let t = Math.ceil(min / step) * step; t <= max; t += step) ticks.push(t);
  } else {
    const stepMonths = months * multiple;
    let t = Date.UTC(new Date(min).getUTCFullYear(), 0, 1);
    while (t < min) t = addMonths(t, stepMonths);
    for (; t <= max; t = addMonths(t, stepMonths)) ticks.push(t);
  }
  const [r0, r1] = range;
  return {
    kind: 'time',
    domain: [min, max],
    range,
    ticks,
    unit,
    map: (ms) => r0 + ((ms - min) / (max - min)) * (r1 - r0),
  };
}
