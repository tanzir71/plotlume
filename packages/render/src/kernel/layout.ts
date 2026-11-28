import type { ScalarRow } from '@plotlume/contracts';

import type { Rect } from './context.js';
import { extent, numberAt } from './data.js';
import type { Point } from './svg.js';

/** Statistics and layout algorithms shared by several chart types. All are deterministic. */

export interface Bin {
  readonly x0: number;
  readonly x1: number;
  readonly count: number;
}

/** `count` equal-width bins over [min, max]; the maximum value falls in the last bin. Empty bins are kept. */
export function bins(values: readonly number[], count: number): Bin[] {
  let [min, max] = extent(values);
  if (min === max) {
    min -= 0.5;
    max += 0.5;
  }
  const width = (max - min) / count;
  const counts = new Array<number>(count).fill(0);
  for (const value of values) {
    const index = Math.min(count - 1, Math.floor((value - min) / width));
    counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts.map((c, i) => ({
    x0: min + i * width,
    x1: i === count - 1 ? max : min + (i + 1) * width,
    count: c,
  }));
}

/** Quantile of sorted values with linear interpolation (p in [0, 1]). */
export function quantile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position);
  const a = sorted[lower] ?? 0;
  const b = sorted[Math.min(sorted.length - 1, lower + 1)] ?? a;
  return a + (b - a) * (position - lower);
}

export interface BoxStats {
  readonly min: number;
  readonly q1: number;
  readonly median: number;
  readonly q3: number;
  readonly max: number;
}

export function boxStats(values: readonly number[]): BoxStats {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    min: sorted[0] ?? 0,
    q1: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    q3: quantile(sorted, 0.75),
    max: sorted[sorted.length - 1] ?? 0,
  };
}

export interface DensityPoint {
  readonly x: number;
  readonly density: number;
}

/**
 * Gaussian kernel density with Silverman's bandwidth, evaluated at `points` evenly spaced values
 * from `domain[0]` to `domain[1]` (default: the data extent widened by one bandwidth on each side).
 */
export function kde(
  values: readonly number[],
  points = 48,
  domain?: readonly [number, number],
): DensityPoint[] {
  const n = values.length;
  if (n === 0) return [];
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const [min, max] = extent(values);
  const bandwidth = Math.max(1.06 * (sd || 1) * Math.pow(n, -0.2), (max - min) / 50 || 1);
  const [lo, hi] = domain ?? [min - bandwidth, max + bandwidth];
  const out: DensityPoint[] = [];
  for (let i = 0; i < points; i++) {
    const x = lo + ((hi - lo) * i) / (points - 1);
    let total = 0;
    for (const value of values) {
      const u = (x - value) / bandwidth;
      total += Math.exp(-0.5 * u * u);
    }
    out.push({ x, density: total / (n * bandwidth * Math.sqrt(2 * Math.PI)) });
  }
  return out;
}

/** Least-squares line through the points. Slope 0 when all x are equal. */
export function linearRegression(points: readonly Point[]): { slope: number; intercept: number } {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  const mx = points.reduce((a, [x]) => a + x, 0) / n;
  const my = points.reduce((a, [, y]) => a + y, 0) / n;
  let numerator = 0;
  let denominator = 0;
  for (const [x, y] of points) {
    numerator += (x - mx) * (y - my);
    denominator += (x - mx) ** 2;
  }
  const slope = denominator === 0 ? 0 : numerator / denominator;
  return { slope, intercept: my - slope * mx };
}

export interface StackSegment {
  readonly key: string;
  /** Series index within `keys`. */
  readonly index: number;
  readonly value: number;
  /** Lower and upper bound of the segment in data units (or shares 0..1 when normalized). */
  readonly y0: number;
  readonly y1: number;
}

/**
 * Stacks `keys` per row: positive values upward from 0, negative values downward from 0, nulls as 0.
 * With `normalize`, each row's segments are shares of the row's absolute total (0..1).
 * Returns one array per row, one segment per key, in key order.
 */
export function stack(
  rows: readonly ScalarRow[],
  keys: readonly string[],
  normalize = false,
): StackSegment[][] {
  return rows.map((row) => {
    const values = keys.map((key) => numberAt(row, key) ?? 0);
    const total = values.reduce((a, b) => a + Math.abs(b), 0);
    let up = 0;
    let down = 0;
    return keys.map((key, index) => {
      const raw = values[index] ?? 0;
      const value = normalize ? (total === 0 ? 0 : raw / total) : raw;
      if (value >= 0) {
        const segment = { key, index, value: raw, y0: up, y1: up + value };
        up += value;
        return segment;
      }
      const segment = { key, index, value: raw, y0: down + value, y1: down };
      down += value;
      return segment;
    });
  });
}

function worst(row: readonly number[], side: number): number {
  const total = row.reduce((a, b) => a + b, 0);
  const max = Math.max(...row);
  const min = Math.min(...row);
  return Math.max((side * side * max) / (total * total), (total * total) / (side * side * min));
}

/**
 * Squarified treemap of positive `values` inside `rect`. Returns one rect per value, in input order.
 * Zero or negative values get an empty rect at the origin of `rect`.
 */
export function squarify(values: readonly number[], rect: Rect): Rect[] {
  const out: Rect[] = values.map(() => ({ x: rect.x, y: rect.y, width: 0, height: 0 }));
  const order = values
    .map((value, index) => ({ value, index }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value || a.index - b.index);
  const total = order.reduce((a, b) => a + b.value, 0);
  if (total === 0) return out;
  const scale = (rect.width * rect.height) / total;
  let free = { ...rect };
  let i = 0;
  while (i < order.length) {
    const side = Math.min(free.width, free.height);
    const row: { value: number; index: number; area: number }[] = [];
    while (i < order.length) {
      const item = order[i]!;
      const area = item.value * scale;
      const next = [...row.map((r) => r.area), area];
      if (
        row.length > 0 &&
        worst(next, side) >
          worst(
            row.map((r) => r.area),
            side,
          )
      )
        break;
      row.push({ ...item, area });
      i++;
    }
    const rowArea = row.reduce((a, b) => a + b.area, 0);
    const horizontal = free.width >= free.height;
    const thickness = rowArea / side;
    let offset = 0;
    for (const item of row) {
      const length = item.area / thickness;
      out[item.index] = horizontal
        ? { x: free.x, y: free.y + offset, width: thickness, height: length }
        : { x: free.x + offset, y: free.y, width: length, height: thickness };
      offset += length;
    }
    free = horizontal
      ? { x: free.x + thickness, y: free.y, width: free.width - thickness, height: free.height }
      : { x: free.x, y: free.y + thickness, width: free.width, height: free.height - thickness };
  }
  return out;
}

/**
 * Beeswarm: places circles of `radius` at `xs` (pixels) around `centerY` without overlap, trying
 * offsets 0, +d, -d, +2d, -2d ... Returns one center per input, in input order.
 */
export function beeswarm(xs: readonly number[], radius: number, centerY: number): Point[] {
  const placed: Point[] = [];
  const out: Point[] = new Array<Point>(xs.length);
  const order = xs.map((x, index) => ({ x, index })).sort((a, b) => a.x - b.x || a.index - b.index);
  const gap = radius * 2 + 1;
  for (const { x, index } of order) {
    let offset = 0;
    for (let step = 0; step < 200; step++) {
      offset = step === 0 ? 0 : Math.ceil(step / 2) * (step % 2 === 1 ? -1 : 1) * (radius + 0.5);
      const y = centerY + offset;
      if (placed.every(([px, py]) => (px - x) ** 2 + (py - y) ** 2 >= gap * gap)) break;
    }
    const point: Point = [x, centerY + offset];
    placed.push(point);
    out[index] = point;
  }
  return out;
}

export interface SankeyNode {
  readonly name: string;
  readonly column: number;
  readonly value: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SankeyLink {
  readonly source: string;
  readonly target: string;
  readonly value: number;
  /** Ribbon edges: source side top/bottom and target side top/bottom (pixels). */
  readonly sy0: number;
  readonly sy1: number;
  readonly ty0: number;
  readonly ty1: number;
  readonly sx: number;
  readonly tx: number;
}

/**
 * Sankey layout. Column = longest path from a source-only node. Node height ∝ max(in, out) flow,
 * nodes stacked top-down in first-seen order with `gap` px between them. Links keep input order.
 * Cycles are not supported: a link whose target is an ancestor of its source is dropped.
 */
export function sankeyLayout(
  links: readonly { source: string; target: string; value: number }[],
  rect: Rect,
  nodeWidth = 10,
  gap = 10,
): { nodes: SankeyNode[]; links: SankeyLink[] } {
  const names: string[] = [];
  for (const link of links) {
    if (!names.includes(link.source)) names.push(link.source);
    if (!names.includes(link.target)) names.push(link.target);
  }
  const column = new Map<string, number>(names.map((name) => [name, 0]));
  const valid: (typeof links)[number][] = [];
  for (let pass = 0; pass < names.length; pass++) {
    let changed = false;
    for (const link of links) {
      const next = (column.get(link.source) ?? 0) + 1;
      if (next > (column.get(link.target) ?? 0) && next < names.length) {
        column.set(link.target, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const link of links) {
    if ((column.get(link.target) ?? 0) > (column.get(link.source) ?? 0) && link.value > 0)
      valid.push(link);
  }
  const inflow = new Map<string, number>();
  const outflow = new Map<string, number>();
  for (const link of valid) {
    outflow.set(link.source, (outflow.get(link.source) ?? 0) + link.value);
    inflow.set(link.target, (inflow.get(link.target) ?? 0) + link.value);
  }
  const flow = (name: string): number => Math.max(inflow.get(name) ?? 0, outflow.get(name) ?? 0);
  const columns = Math.max(...[...column.values()]) + 1;
  const byColumn: string[][] = Array.from({ length: columns }, () => []);
  for (const name of names) byColumn[column.get(name) ?? 0]!.push(name);
  const ky = Math.min(
    ...byColumn.map((col) => {
      const total = col.reduce((a, name) => a + flow(name), 0);
      return total === 0 ? Infinity : (rect.height - gap * (col.length - 1)) / total;
    }),
  );
  const nodes = new Map<string, SankeyNode>();
  byColumn.forEach((col, c) => {
    const x = columns === 1 ? rect.x : rect.x + ((rect.width - nodeWidth) * c) / (columns - 1);
    let y = rect.y;
    for (const name of col) {
      const height = Math.max(1, flow(name) * ky);
      nodes.set(name, { name, column: c, value: flow(name), x, y, width: nodeWidth, height });
      y += height + gap;
    }
  });
  const sourceOffset = new Map<string, number>();
  const targetOffset = new Map<string, number>();
  const placed: SankeyLink[] = valid.map((link) => {
    const s = nodes.get(link.source)!;
    const t = nodes.get(link.target)!;
    const thickness = link.value * ky;
    const so = sourceOffset.get(link.source) ?? 0;
    const to = targetOffset.get(link.target) ?? 0;
    sourceOffset.set(link.source, so + thickness);
    targetOffset.set(link.target, to + thickness);
    return {
      source: link.source,
      target: link.target,
      value: link.value,
      sx: s.x + s.width,
      tx: t.x,
      sy0: s.y + so,
      sy1: s.y + so + thickness,
      ty0: t.y + to,
      ty1: t.y + to + thickness,
    };
  });
  return { nodes: names.map((name) => nodes.get(name)!), links: placed };
}
