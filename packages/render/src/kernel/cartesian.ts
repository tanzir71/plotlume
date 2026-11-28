import type { ScalarValue } from '@plotlume/contracts';
import { CHART_TYPE_SCALE } from '@plotlume/contracts/palette';

import { label, measureText, truncate, type Rect, type RenderContext } from './context.js';
import { isDateColumn, isNumberColumn, labelOf, parseDate } from './data.js';
import {
  bandScale,
  linearScale,
  pointScale,
  timeScale,
  type BandScale,
  type LinearScale,
  type PointScale,
  type TimeScale,
} from './scales.js';
import { el } from './svg.js';

/** Two-axis frame: scales, gridlines, tick labels, annotations and reference lines. */

export type XSpec =
  /** Time scale for date strings, linear for numbers, point scale for anything else. */
  | { readonly kind: 'auto'; readonly values: readonly ScalarValue[] }
  | { readonly kind: 'band'; readonly keys: readonly string[] }
  | { readonly kind: 'point'; readonly keys: readonly string[] }
  /** `percent`: values are shares 0..1 and tick labels read "20%". */
  | {
      readonly kind: 'linear';
      readonly values: readonly number[];
      readonly zero?: boolean;
      readonly percent?: boolean;
    };

export type YSpec =
  | {
      readonly kind: 'linear';
      readonly values: readonly number[];
      readonly zero?: boolean;
      readonly percent?: boolean;
    }
  /** Bands from top to bottom in key order. */
  | { readonly kind: 'band'; readonly keys: readonly string[] }
  /** Points from top to bottom in key order. */
  | { readonly kind: 'point'; readonly keys: readonly string[] };

export type AxisScale = LinearScale | BandScale | PointScale | TimeScale;

export interface XYFrame {
  readonly plot: Rect;
  readonly x: AxisScale;
  readonly y: AxisScale;
  /** Pixel x of a data cell (band: band center). Null when the value does not fit the scale. */
  xPos(value: ScalarValue): number | null;
  /** Pixel y of a data cell (band: band center). Null when the value does not fit the scale. */
  yPos(value: ScalarValue): number | null;
  /** The x scale; throws if it is not of that kind. */
  xBand(): BandScale;
  xLinear(): LinearScale;
  yBand(): BandScale;
  yLinear(): LinearScale;
  /** Pixel of the value 0 on a linear y axis, clamped into the plot (bottom edge when 0 is outside). */
  yZero(): number;
  /** Pixel of the value 0 on a linear x axis, clamped into the plot (left edge when 0 is outside). */
  xZero(): number;
  /** Gridlines. Draw before the marks. */
  readonly grid: string;
  /** Tick labels, baseline and axis titles. Draw after the marks. */
  readonly axes: string;
  /** `spec.annotations` and `spec.references`. Draw last. */
  readonly overlays: string;
}

const TICK = CHART_TYPE_SCALE.tick.size;
const CATEGORY = CHART_TYPE_SCALE.label.size;

function axisBound(value: number | 'auto' | undefined): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

type ResolvedX =
  | { kind: 'time'; values: number[] }
  | { kind: 'linear'; values: number[]; zero: boolean; percent: boolean }
  | { kind: 'band' | 'point'; keys: string[] };

function resolveX(spec: XSpec): ResolvedX {
  if (spec.kind === 'band' || spec.kind === 'point')
    return { kind: spec.kind, keys: [...spec.keys] };
  if (spec.kind === 'linear')
    return {
      kind: 'linear',
      values: [...spec.values],
      zero: spec.zero ?? false,
      percent: spec.percent ?? false,
    };
  if (isDateColumn(spec.values)) {
    return {
      kind: 'time',
      values: spec.values.map(parseDate).filter((ms): ms is number => ms !== null),
    };
  }
  if (isNumberColumn(spec.values)) {
    return {
      kind: 'linear',
      values: spec.values.filter((v): v is number => typeof v === 'number'),
      zero: false,
      percent: false,
    };
  }
  const keys: string[] = [];
  for (const value of spec.values) {
    const key = labelOf(value);
    if (key !== '' && !keys.includes(key)) keys.push(key);
  }
  return { kind: 'point', keys };
}

function position(scale: AxisScale, value: ScalarValue): number | null {
  switch (scale.kind) {
    case 'linear':
      return typeof value === 'number' ? scale.map(value) : null;
    case 'time': {
      const ms = parseDate(value);
      return ms === null ? null : scale.map(ms);
    }
    case 'band': {
      const key = labelOf(value);
      return scale.keys.includes(key) ? scale.center(key) : null;
    }
    case 'point': {
      const key = labelOf(value);
      return scale.keys.includes(key) ? scale.map(key) : null;
    }
  }
}

export function xyFrame(ctx: RenderContext, area: Rect, xSpec: XSpec, ySpec: YSpec): XYFrame {
  const axis = ctx.spec.axis;
  const showX = axis?.x?.show !== false;
  const showY = axis?.y?.show !== false;
  const xTitle = axis?.x?.label;
  const yTitle = axis?.y?.label;
  const palette = ctx.palette;
  const rx = resolveX(xSpec);
  const fmt = ctx.fmt;

  // Left inset from the widest y label.
  const yCount = Math.max(2, Math.min(6, Math.floor(area.height / 45)));
  let yLabels: string[] = [];
  if (ySpec.kind === 'linear') {
    const probe = linearScale(ySpec.values, [0, 1], {
      zero: ySpec.zero ?? false,
      tickCount: yCount,
      ...(axisBound(axis?.y?.min) === undefined ? {} : { min: axisBound(axis?.y?.min)! }),
      ...(axisBound(axis?.y?.max) === undefined ? {} : { max: axisBound(axis?.y?.max)! }),
    });
    yLabels = probe.ticks.map((tick) => (ySpec.percent ? fmt.percent(tick) : fmt.tick(tick)));
  } else {
    yLabels = ySpec.keys.map((key) => truncate(key, area.width * 0.38, CATEGORY));
  }
  const labelSize = ySpec.kind === 'linear' ? TICK : CATEGORY;
  const left = showY
    ? Math.ceil(Math.max(0, ...yLabels.map((text) => measureText(text, labelSize)))) + 10
    : 0;
  const top = yTitle === undefined ? 6 : 20;
  const bottom = (showX ? 24 : 6) + (xTitle === undefined ? 0 : 16);
  const right = rx.kind === 'band' ? 4 : 14;
  const plot: Rect = {
    x: area.x + left,
    y: area.y + top,
    width: Math.max(20, area.width - left - right),
    height: Math.max(20, area.height - top - bottom),
  };
  const xRange = [plot.x, plot.x + plot.width] as const;
  const bottomY = plot.y + plot.height;

  const xMin = axisBound(axis?.x?.min);
  const xMax = axisBound(axis?.x?.max);
  let x: AxisScale;
  const xCount = Math.max(2, Math.min(6, Math.floor(plot.width / 90)));
  if (rx.kind === 'time') x = timeScale(rx.values, xRange, xCount);
  else if (rx.kind === 'linear') {
    x = linearScale(rx.values, xRange, {
      zero: rx.zero,
      tickCount: xCount,
      ...(xMin === undefined ? {} : { min: xMin }),
      ...(xMax === undefined ? {} : { max: xMax }),
    });
  } else if (rx.kind === 'band') x = bandScale(rx.keys, xRange);
  else x = pointScale(rx.keys, xRange);

  const yMin = axisBound(axis?.y?.min);
  const yMax = axisBound(axis?.y?.max);
  let y: AxisScale;
  if (ySpec.kind === 'linear') {
    y = linearScale(ySpec.values, [bottomY, plot.y], {
      zero: ySpec.zero ?? false,
      tickCount: yCount,
      ...(yMin === undefined ? {} : { min: yMin }),
      ...(yMax === undefined ? {} : { max: yMax }),
    });
  } else if (ySpec.kind === 'band') y = bandScale(ySpec.keys, [plot.y, bottomY]);
  else y = pointScale(ySpec.keys, [plot.y, bottomY]);

  const clampY = (value: number): number => Math.min(bottomY, Math.max(plot.y, value));
  const clampX = (value: number): number => Math.min(plot.x + plot.width, Math.max(plot.x, value));
  const yZero = (): number => {
    if (y.kind !== 'linear') return bottomY;
    const [lo, hi] = y.domain;
    return lo <= 0 && hi >= 0 ? clampY(y.map(0)) : bottomY;
  };
  const xZero = (): number => {
    if (x.kind !== 'linear') return plot.x;
    const [lo, hi] = x.domain;
    return lo <= 0 && hi >= 0 ? clampX(x.map(0)) : plot.x;
  };

  // Gridlines.
  const grid: string[] = [];
  const gridLine = (x1: number, y1: number, x2: number, y2: number): string =>
    el('line', { x1, y1, x2, y2, stroke: palette.grid, 'stroke-width': 1 });
  if (y.kind === 'linear' && axis?.y?.showGrid !== false) {
    for (const tick of y.ticks)
      grid.push(gridLine(plot.x, y.map(tick), plot.x + plot.width, y.map(tick)));
  }
  const xGridDefault = y.kind !== 'linear';
  if ((x.kind === 'linear' || x.kind === 'time') && (axis?.x?.showGrid ?? xGridDefault)) {
    const scale = x;
    for (const tick of scale.ticks)
      grid.push(gridLine(scale.map(tick), plot.y, scale.map(tick), bottomY));
  }

  // Tick labels and baseline.
  const axes: string[] = [];
  if (showY) {
    if (y.kind === 'linear') {
      y.ticks.forEach((tick, i) => {
        axes.push(
          label(ctx, yLabels[i] ?? fmt.tick(tick), plot.x - 8, y.map(tick), {
            size: 'tick',
            tone: 'muted',
            anchor: 'end',
            middle: true,
          }),
        );
      });
    } else {
      const scale = y;
      scale.keys.forEach((key, i) => {
        const cy = scale.kind === 'band' ? scale.center(key) : scale.map(key);
        axes.push(
          label(ctx, yLabels[i] ?? key, plot.x - 8, cy, {
            size: 'label',
            tone: 'secondary',
            anchor: 'end',
            middle: true,
          }),
        );
      });
    }
  }
  if (showX) {
    const tickY = bottomY + 16;
    if (x.kind === 'linear') {
      for (const tick of x.ticks)
        axes.push(
          label(
            ctx,
            rx.kind === 'linear' && rx.percent ? fmt.percent(tick) : fmt.tick(tick),
            x.map(tick),
            tickY,
            {
              size: 'tick',
              tone: 'muted',
              anchor: 'middle',
            },
          ),
        );
    } else if (x.kind === 'time') {
      const scale = x;
      for (const tick of scale.ticks) {
        axes.push(
          label(ctx, fmt.date(tick, scale.unit), scale.map(tick), tickY, {
            size: 'tick',
            tone: 'muted',
            anchor: 'middle',
          }),
        );
      }
    } else {
      const scale = x;
      const room =
        scale.kind === 'band' ? Math.abs(scale.step) : Math.abs(scale.step) || plot.width;
      const dateKeys = scale.keys.length > 0 && scale.keys.every((key) => parseDate(key) !== null);
      const unit = scale.keys.every((key) => key.length === 7) ? 'month' : 'day';
      const texts = scale.keys.map((key) => (dateKeys ? fmt.date(parseDate(key) ?? 0, unit) : key));
      const widths = texts.map((text) => measureText(text, TICK) + 8);
      const widest = Math.max(1, ...widths);
      const every = Math.max(1, Math.ceil(widest / Math.max(1, room)));
      scale.keys.forEach((key, i) => {
        if (i % every !== 0) return;
        const cx = scale.kind === 'band' ? scale.center(key) : scale.map(key);
        const raw = texts[i] ?? key;
        const text = every === 1 && scale.kind === 'band' ? truncate(raw, room - 4, TICK) : raw;
        axes.push(label(ctx, text, cx, tickY, { size: 'tick', tone: 'muted', anchor: 'middle' }));
      });
    }
  }
  if (y.kind === 'linear')
    axes.push(
      el('line', {
        x1: plot.x,
        y1: yZero(),
        x2: plot.x + plot.width,
        y2: yZero(),
        stroke: palette.axis,
        'stroke-width': 1,
      }),
    );
  else if (x.kind === 'linear')
    axes.push(
      el('line', {
        x1: xZero(),
        y1: plot.y,
        x2: xZero(),
        y2: bottomY,
        stroke: palette.axis,
        'stroke-width': 1,
      }),
    );
  if (yTitle !== undefined)
    axes.push(label(ctx, yTitle, area.x, plot.y - 8, { size: 'tick', tone: 'muted' }));
  if (xTitle !== undefined)
    axes.push(
      label(ctx, xTitle, plot.x + plot.width, bottomY + 34, {
        size: 'tick',
        tone: 'muted',
        anchor: 'end',
      }),
    );

  // Annotations and reference lines.
  const overlays: string[] = [];
  for (const note of ctx.spec.annotations ?? []) {
    const px = position(x, note.x);
    if (px === null) continue;
    overlays.push(
      el('line', {
        x1: px,
        y1: plot.y,
        x2: px,
        y2: bottomY,
        stroke: palette.axis,
        'stroke-width': 1,
        'stroke-dasharray': '3 3',
      }),
      label(ctx, note.label, px + 4, plot.y + 10, { size: 'tick', tone: 'secondary' }),
    );
  }
  for (const reference of ctx.spec.references ?? []) {
    if (reference.axis === 'y' && y.kind === 'linear') {
      const py = clampY(y.map(reference.value));
      overlays.push(
        el('line', {
          x1: plot.x,
          y1: py,
          x2: plot.x + plot.width,
          y2: py,
          stroke: palette.text,
          'stroke-width': 1,
          'stroke-dasharray': '4 3',
        }),
        label(ctx, reference.label, plot.x + plot.width, py - 5, {
          size: 'tick',
          tone: 'secondary',
          anchor: 'end',
        }),
      );
    } else if (reference.axis === 'x' && x.kind === 'linear') {
      const px = clampX(x.map(reference.value));
      overlays.push(
        el('line', {
          x1: px,
          y1: plot.y,
          x2: px,
          y2: bottomY,
          stroke: palette.text,
          'stroke-width': 1,
          'stroke-dasharray': '4 3',
        }),
        label(ctx, reference.label, px + 4, plot.y + 10, { size: 'tick', tone: 'secondary' }),
      );
    }
  }

  const expect = <K extends AxisScale['kind']>(
    scale: AxisScale,
    kind: K,
    name: string,
  ): Extract<AxisScale, { kind: K }> => {
    if (scale.kind !== kind) throw new Error(`${name} scale is ${scale.kind}, not ${kind}`);
    return scale as Extract<AxisScale, { kind: K }>;
  };

  return {
    plot,
    x,
    y,
    xPos: (value) => position(x, value),
    yPos: (value) => position(y, value),
    xBand: () => expect(x, 'band', 'x'),
    xLinear: () => expect(x, 'linear', 'x'),
    yBand: () => expect(y, 'band', 'y'),
    yLinear: () => expect(y, 'linear', 'y'),
    yZero,
    xZero,
    grid: grid.join(''),
    axes: axes.join(''),
    overlays: overlays.join(''),
  };
}
