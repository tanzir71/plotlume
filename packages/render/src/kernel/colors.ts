import type { ChartPalette } from '@plotlume/contracts/palette';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';

import { labelOf } from './data.js';

/** Color choice. Renderers never write a color literal; they call these helpers or read the palette. */

/** Series color by index, cycling through `palette.categorical`. */
export function seriesColor(palette: ChartPalette, index: number): string {
  const colors = palette.categorical;
  return colors[((index % colors.length) + colors.length) % colors.length] ?? palette.focus;
}

/** Labels listed in `spec.highlight`, as display text. */
export function highlightLabels(spec: ChartSpecV2): ReadonlySet<string> {
  return new Set((spec.highlight ?? []).map((value) => labelOf(value)));
}

/**
 * Color of a category, label, region or series. With `spec.highlight` set, listed labels get
 * `palette.focus` and all others `palette.muted`; without it, `seriesColor(palette, index)`.
 */
export function categoryColor(
  spec: ChartSpecV2,
  palette: ChartPalette,
  label: string,
  index: number,
): string {
  const highlight = highlightLabels(spec);
  if (highlight.size === 0) return seriesColor(palette, index);
  return highlight.has(label) ? palette.focus : palette.muted;
}

/** One of the five sequential steps for `value` within [min, max] (equal intervals). */
export function sequentialColor(
  palette: ChartPalette,
  value: number,
  domain: readonly [number, number],
): string {
  const steps = palette.sequential;
  const [min, max] = domain;
  if (max <= min) return steps[2] ?? palette.focus;
  const t = (value - min) / (max - min);
  const index = Math.min(steps.length - 1, Math.max(0, Math.floor(t * steps.length)));
  return steps[index] ?? palette.focus;
}

/** `palette.positive` for values >= 0, `palette.negative` below 0. */
export function signColor(palette: ChartPalette, value: number): string {
  return value >= 0 ? palette.positive : palette.negative;
}

function luminance(hex: string): number | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const channel = (offset: number): number => {
    const c = parseInt(match[1]!.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Text color for a label drawn on top of `fill`: whichever of palette.text and palette.background contrasts more. */
export function textOn(palette: ChartPalette, fill: string): string {
  const base = luminance(fill);
  const text = luminance(palette.text);
  const background = luminance(palette.background);
  if (base === null || text === null || background === null) return palette.text;
  return contrast(base, text) >= contrast(base, background) ? palette.text : palette.background;
}
