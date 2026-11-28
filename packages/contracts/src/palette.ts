import type { ThemeTokens } from './theme.js';

/**
 * Flat premium chart palette. Values mirror the Figma "Plotlume / Color" variables
 * (chart/1..6, chart/muted, chart/area, chart/seq/1..5, chart/grid, text/*, border/strong).
 * Renderers use only these colors: no gradients, no shadows, no transparency in fills.
 */

export type ThemeMode = 'light' | 'dark';

export interface ChartPalette {
  readonly mode: ThemeMode;
  /** Chart background (bg/surface). */
  readonly background: string;
  /** Titles, values, strong labels (text/primary). */
  readonly text: string;
  /** Description, legend and category labels (text/secondary). */
  readonly textSecondary: string;
  /** Tick labels and source line (text/tertiary). */
  readonly textMuted: string;
  /** Gridlines (chart/grid). */
  readonly grid: string;
  /** Baselines, axis lines, reference lines (border/strong). */
  readonly axis: string;
  /** Series colors in order (chart/1..6). */
  readonly categorical: readonly string[];
  /** Highlighted mark when `spec.highlight` is set (chart/1 unless the theme accent overrides it). */
  readonly focus: string;
  /** Non-highlighted marks and empty map regions (chart/muted). */
  readonly muted: string;
  /** Fill under a single-series area (chart/area). */
  readonly areaFill: string;
  /** Five-step sequential ramp, light to strong (chart/seq/1..5). */
  readonly sequential: readonly string[];
  /** Increase, gain, positive value (chart/1). */
  readonly positive: string;
  /** Decrease, loss, negative value (chart/4). */
  readonly negative: string;
  /** Totals in waterfalls and goals in bullets (text/primary). */
  readonly total: string;
}

export const LIGHT_PALETTE: ChartPalette = {
  mode: 'light',
  background: '#ffffff',
  text: '#15181b',
  textSecondary: '#585e65',
  textMuted: '#878d93',
  grid: '#edede9',
  axis: '#c8c9c1',
  categorical: ['#134e5a', '#d9a84e', '#8ccfcc', '#b07487', '#6c7a8d', '#6e5a45'],
  focus: '#134e5a',
  muted: '#d8d8d3',
  areaFill: '#e3edec',
  sequential: ['#e6efee', '#c3dcdb', '#86b7ba', '#3f818b', '#134e5a'],
  positive: '#134e5a',
  negative: '#b07487',
  total: '#15181b',
};

export const DARK_PALETTE: ChartPalette = {
  mode: 'dark',
  background: '#181b1e',
  text: '#f1f1ee',
  textSecondary: '#a6acb2',
  textMuted: '#70777e',
  grid: '#24292d',
  axis: '#3e454c',
  categorical: ['#7ccbd0', '#e3b866', '#3e828b', '#d095a7', '#8e9aab', '#b39a7e'],
  focus: '#7ccbd0',
  muted: '#3a4045',
  areaFill: '#172a2d',
  sequential: ['#1a2a2d', '#21434a', '#2c676f', '#4b989f', '#8ccfcc'],
  positive: '#7ccbd0',
  negative: '#d095a7',
  total: '#f1f1ee',
};

export const PALETTES: Readonly<Record<ThemeMode, ChartPalette>> = {
  light: LIGHT_PALETTE,
  dark: DARK_PALETTE,
};

export const FONT_STACKS = {
  geist: "Geist, 'Geist Fallback', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  system: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
} as const;

/** Type scale used inside charts, from the Figma text styles (px). */
export const CHART_TYPE_SCALE = {
  title: { size: 16, weight: 600 },
  description: { size: 13, weight: 400, lineHeight: 18 },
  label: { size: 12, weight: 500 },
  tick: { size: 11, weight: 400 },
  value: { size: 12, weight: 600 },
  kpi: { size: 32, weight: 600 },
  source: { size: 11, weight: 400 },
} as const;

/**
 * The palette a chart renders with. `mode` wins over `theme.mode`; theme tokens override the
 * background, text, grid, focus (accent) and categorical colors.
 */
export function resolvePalette(mode: ThemeMode | undefined, theme?: ThemeTokens): ChartPalette {
  const base = PALETTES[mode ?? theme?.mode ?? 'light'];
  if (!theme) return base;
  return {
    ...base,
    background: theme.background,
    text: theme.foreground,
    total: theme.foreground,
    grid: theme.grid,
    focus: theme.accent,
    categorical: theme.palette,
  };
}

/** Every color a renderer may write into `fill`, `stroke` or `stop-color` for this palette. */
export function allowedColors(palette: ChartPalette): ReadonlySet<string> {
  return new Set([
    palette.background,
    palette.text,
    palette.textSecondary,
    palette.textMuted,
    palette.grid,
    palette.axis,
    palette.focus,
    palette.muted,
    palette.areaFill,
    palette.positive,
    palette.negative,
    palette.total,
    ...palette.categorical,
    ...palette.sequential,
  ]);
}
