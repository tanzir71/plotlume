import type { ScalarRow } from '@plotlume/contracts';
import type { ChartTypeV2 } from '@plotlume/contracts/chart-catalog';
import {
  CHART_TYPE_SCALE,
  FONT_STACKS,
  resolvePalette,
  type ChartPalette,
  type ThemeMode,
} from '@plotlume/contracts/palette';
import {
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  MAX_SIZE,
  MIN_SIZE,
  RenderError,
  SVG_NAMESPACE,
  type ChromeMode,
  type RenderOptions,
} from '@plotlume/contracts/render-api';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';

import { createFormatter, type Formatter } from './format.js';
import { el, escapeXml, textEl } from './svg.js';

/** Render context, chart frame, legend and text helpers shared by every chart renderer. */

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RenderContext {
  readonly spec: ChartSpecV2;
  readonly rows: readonly ScalarRow[];
  readonly width: number;
  readonly height: number;
  readonly mode: ThemeMode;
  readonly chrome: ChromeMode;
  readonly idPrefix: string;
  readonly palette: ChartPalette;
  readonly fmt: Formatter;
  readonly font: string;
  /** Area for legend and plot: inside the padding, below the title block, above the source line. */
  readonly body: Rect;
  /** Title, description and source text (empty for chrome 'plot'). Written by `finishChart`. */
  readonly chromeSvg: string;
}

/** Renders one chart type. Returns the complete `<svg>` string (call `finishChart` last). */
export type ChartRenderer = (ctx: RenderContext) => string;
export type RendererMap = Partial<Record<ChartTypeV2, ChartRenderer>>;

export type TextSize = keyof typeof CHART_TYPE_SCALE;
export type TextTone = 'text' | 'secondary' | 'muted';

export interface TextOptions {
  /** Default 'label'. */
  readonly size?: TextSize;
  /** Default 'secondary'. Ignored when `fill` is set. */
  readonly tone?: TextTone;
  readonly fill?: string;
  /** Default 'start'. */
  readonly anchor?: 'start' | 'middle' | 'end';
  /** Center the text vertically on `y` (adds dy="0.35em"). Default false: `y` is the baseline. */
  readonly middle?: boolean;
  /** Overrides the weight of `size`. */
  readonly weight?: number;
}

const WIDE = /[MWmw@%]/;
const NARROW = /[il.,:;|'!ftjrI() ]/;

/** Approximate rendered width of `text` in px at font `size` (no DOM available). */
export function measureText(text: string, size: number): number {
  let units = 0;
  for (const char of text) {
    if (WIDE.test(char)) units += 0.82;
    else if (NARROW.test(char)) units += 0.3;
    else if (/[A-Z]/.test(char)) units += 0.64;
    else if (/[0-9]/.test(char)) units += 0.56;
    else units += 0.52;
  }
  return units * size;
}

/** `text` shortened with "…" so it fits `maxWidth` at `size`. */
export function truncate(text: string, maxWidth: number, size: number): string {
  if (measureText(text, size) <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && measureText(`${out}…`, size) > maxWidth) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

/** Word-wraps `text` into at most `maxLines` lines; the last line is truncated. */
export function wrapText(text: string, maxWidth: number, size: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter((word) => word !== '');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current === '' ? word : `${current} ${word}`;
    if (measureText(candidate, size) <= maxWidth || current === '') current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== '') lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = truncate(
    `${kept[maxLines - 1] ?? ''} ${lines.slice(maxLines).join(' ')}`,
    maxWidth,
    size,
  );
  return kept;
}

/** A `<text>` element in the chart type scale. */
export function label(
  ctx: RenderContext,
  content: string,
  x: number,
  y: number,
  options: TextOptions = {},
): string {
  const style = CHART_TYPE_SCALE[options.size ?? 'label'];
  const tone = options.tone ?? 'secondary';
  const fill =
    options.fill ??
    (tone === 'text'
      ? ctx.palette.text
      : tone === 'muted'
        ? ctx.palette.textMuted
        : ctx.palette.textSecondary);
  return textEl(content, {
    x,
    y,
    dy: options.middle ? '0.35em' : undefined,
    'font-size': style.size,
    'font-weight': options.weight ?? style.weight,
    fill,
    'text-anchor':
      options.anchor === undefined || options.anchor === 'start' ? undefined : options.anchor,
  });
}

const ID_PATTERN = /^[A-Za-z][\w-]{0,31}$/;

function checkSize(name: string, value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < MIN_SIZE || value > MAX_SIZE) {
    throw new RenderError(
      'invalid_options',
      `${name} must be an integer from ${MIN_SIZE} to ${MAX_SIZE}`,
    );
  }
  return value;
}

/** Validates options and lays out the chart frame. `spec` must already be parsed by chartSpecV2Schema. */
export function createContext(spec: ChartSpecV2, options: RenderOptions = {}): RenderContext {
  const width = checkSize('width', options.width, DEFAULT_WIDTH);
  const height = checkSize('height', options.height, DEFAULT_HEIGHT);
  if (options.theme !== undefined && options.theme !== 'light' && options.theme !== 'dark') {
    throw new RenderError('invalid_options', 'theme must be "light" or "dark"');
  }
  if (options.chrome !== undefined && options.chrome !== 'full' && options.chrome !== 'plot') {
    throw new RenderError('invalid_options', 'chrome must be "full" or "plot"');
  }
  const idPrefix = options.idPrefix ?? 'pl';
  if (!ID_PATTERN.test(idPrefix))
    throw new RenderError('invalid_options', 'idPrefix must match ^[A-Za-z][\\w-]{0,31}$');
  const palette = resolvePalette(options.theme, spec.theme);
  const chrome = options.chrome ?? 'full';
  const font = FONT_STACKS[spec.theme?.font ?? 'geist'];
  const pad = chrome === 'full' ? 16 : 8;
  const inner = width - pad * 2;

  let top = pad;
  let bottom = height - pad;
  const parts: string[] = [];
  const partial = { palette } as RenderContext;
  if (chrome === 'full') {
    const title = CHART_TYPE_SCALE.title;
    const description = CHART_TYPE_SCALE.description;
    parts.push(
      label(partial, truncate(spec.title, inner, title.size), pad, pad + 13, {
        size: 'title',
        tone: 'text',
      }),
    );
    top = pad + 20;
    for (const line of wrapText(spec.description, inner, description.size, 2)) {
      parts.push(label(partial, line, pad, top + 14, { size: 'description', tone: 'secondary' }));
      top += description.lineHeight;
    }
    top += 12;
    if (spec.source !== undefined) {
      parts.push(
        label(partial, truncate(`Source: ${spec.source}`, inner, 11), pad, height - pad, {
          size: 'source',
          tone: 'muted',
        }),
      );
      bottom = height - pad - 20;
    }
  }
  return {
    spec,
    rows: spec.data,
    width,
    height,
    mode: palette.mode,
    chrome,
    idPrefix,
    palette,
    fmt: createFormatter(spec.format),
    font,
    body: { x: pad, y: top, width: inner, height: Math.max(40, bottom - top) },
    chromeSvg: parts.join(''),
  };
}

export interface LegendItem {
  readonly label: string;
  readonly color: string;
  /** 'dot' for points and slices, 'line' for line series, 'square' for bars and areas. */
  readonly shape: 'dot' | 'line' | 'square';
}

export interface Layout {
  /** Where marks, axes and tick labels go. */
  readonly plot: Rect;
  /** Legend SVG, '' when no legend is shown. */
  readonly legend: string;
}

/**
 * Splits `ctx.body` into a legend row and the plot. The legend is shown when there are at least
 * two items and `spec.legend.show` is not false; it always sits above the plot.
 */
export function layoutPlot(ctx: RenderContext, items: readonly LegendItem[]): Layout {
  const body = ctx.body;
  if (items.length < 2 || ctx.spec.legend?.show === false) return { plot: body, legend: '' };
  const parts: string[] = [];
  let x = body.x;
  let y = body.y + 8;
  const size = CHART_TYPE_SCALE.label.size;
  for (const item of items) {
    const text = truncate(item.label, body.width / 2, size);
    const itemWidth = 14 + measureText(text, size) + 16;
    if (x > body.x && x + itemWidth > body.x + body.width) {
      x = body.x;
      y += 20;
    }
    const swatch =
      item.shape === 'line'
        ? el('rect', { x, y: y - 1, width: 10, height: 2, fill: item.color })
        : item.shape === 'square'
          ? el('rect', { x: x + 1, y: y - 4, width: 8, height: 8, rx: 1.5, fill: item.color })
          : el('circle', { cx: x + 5, cy: y, r: 4, fill: item.color });
    parts.push(
      swatch,
      label(ctx, text, x + 14, y, { size: 'label', tone: 'secondary', middle: true }),
    );
    x += itemWidth;
  }
  const used = y - body.y + 18;
  return {
    plot: {
      x: body.x,
      y: body.y + used,
      width: body.width,
      height: Math.max(40, body.height - used),
    },
    legend: el('g', { 'aria-hidden': 'true' }, parts),
  };
}

/** Legend items for a list of series using `colors[i]`. */
export function seriesLegend(
  series: readonly { readonly label: string }[],
  colors: readonly string[],
  shape: LegendItem['shape'],
): LegendItem[] {
  return series.map((item, i) => ({
    label: item.label,
    color: colors[i] ?? colors[0] ?? '',
    shape,
  }));
}

/** Wraps the layers into the root `<svg>` with title, description, background and chrome text. */
export function finishChart(ctx: RenderContext, layers: readonly string[]): string {
  const id = ctx.idPrefix;
  const head =
    `<svg xmlns="${SVG_NAMESPACE}" width="${ctx.width}" height="${ctx.height}" viewBox="0 0 ${ctx.width} ${ctx.height}"` +
    ` role="img" aria-labelledby="${id}-title ${id}-desc" font-family="${escapeXml(ctx.font)}">`;
  return [
    head,
    `<title id="${id}-title">${escapeXml(ctx.spec.title)}</title>`,
    `<desc id="${id}-desc">${escapeXml(ctx.spec.description)}</desc>`,
    el('rect', { width: ctx.width, height: ctx.height, fill: ctx.palette.background }),
    ctx.chromeSvg,
    ...layers,
    '</svg>',
  ].join('');
}
