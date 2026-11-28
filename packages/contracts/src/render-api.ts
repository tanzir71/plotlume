import type { ChartTypeV2 } from './chart-catalog.js';
import type { ChartSpecV1 } from './chart-spec.js';
import type { ThemeMode } from './palette.js';
import type { ScalarRow } from './scalar.js';
import type { ChartSpecV2, EncodingV2 } from './spec-v2.js';

/**
 * Public contract of the portable renderer (`@plotlume/render`), the `<plotlume-chart>` web
 * component (`@plotlume/embed`) and the v2 public API routes. Planner-owned and frozen.
 */

export const DEFAULT_WIDTH = 640;
export const DEFAULT_HEIGHT = 400;
export const MIN_SIZE = 120;
export const MAX_SIZE = 2400;

export type ChromeMode = 'full' | 'plot';

export interface RenderOptions {
  /** Pixel width of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_WIDTH. */
  readonly width?: number;
  /** Pixel height of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_HEIGHT. */
  readonly height?: number;
  /** Color mode. Default: `spec.theme.mode`, then 'light'. */
  readonly theme?: ThemeMode;
  /** 'full' draws title, description and source inside the SVG; 'plot' draws only the chart. Default 'full'. */
  readonly chrome?: ChromeMode;
  /** Prefix for element ids inside the SVG, so several charts can share one page. Default 'pl'. */
  readonly idPrefix?: string;
}

export interface RenderResult {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
  readonly type: ChartTypeV2;
}

/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

/** Signature of `upgradeSpecV1` in `@plotlume/render`. */
export type UpgradeSpecV1 = (spec: ChartSpecV1) => ChartSpecV2;

/* ----- exports and helpers in @plotlume/render (implemented by handover cards) ----- */

export interface HtmlExportOptions extends RenderOptions {
  /** `lang` attribute of the document. Default 'en'. */
  readonly lang?: string;
}

/** `toHtmlDocument`: a standalone HTML page with the inline SVG and an accessible data table. */
export type ToHtmlDocument = (spec: unknown, options?: HtmlExportOptions) => string;

/** `toMermaid`: Mermaid source for line, multi-line, column, bar, pie and donut; null for other types. */
export type ToMermaid = (spec: unknown) => string | null;

/** `toCanonicalJson`: the validated spec as JSON with object keys sorted, two-space indent, trailing newline. */
export type ToCanonicalJson = (spec: unknown) => string;

/** Default script URL used in embed snippets (the npm package served by jsDelivr). */
export const DEFAULT_EMBED_SCRIPT_URL =
  'https://cdn.jsdelivr.net/npm/@plotlume/embed/dist/plotlume-chart.js';

export interface EmbedSnippetOptions {
  /** Script URL of the bundle. Default DEFAULT_EMBED_SCRIPT_URL. */
  readonly scriptUrl?: string;
  readonly theme?: ThemeMode;
  readonly height?: number;
}

/** `toEmbedSnippet`: HTML that renders the chart on any static page (GitHub Pages, docs, blogs). */
export type ToEmbedSnippet = (spec: unknown, options?: EmbedSnippetOptions) => string;

export interface ChartRecommendation {
  readonly type: ChartTypeV2;
  readonly encoding: EncodingV2;
  /** One sentence shown to the user, e.g. "Revenue over time". */
  readonly reason: string;
}

/** `recommendCharts`: ranked chart suggestions for a dataset; every suggestion forms a valid v2 spec. */
export type RecommendCharts = (rows: readonly ScalarRow[], limit?: number) => ChartRecommendation[];

export const RENDER_ERROR_CODES = ['invalid_spec', 'invalid_options', 'unsupported_type'] as const;
export type RenderErrorCode = (typeof RENDER_ERROR_CODES)[number];

export class RenderError extends Error {
  readonly code: RenderErrorCode;
  readonly issues: readonly string[];

  constructor(code: RenderErrorCode, message: string, issues: readonly string[] = []) {
    super(message);
    this.name = 'RenderError';
    this.code = code;
    this.issues = issues;
  }
}

/** Every data mark carries `data-pl-mark="<MarkKind>"`. Nothing else in the SVG carries it. */
export const MARK_ATTRIBUTE = 'data-pl-mark';
export const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/* ----- <plotlume-chart> web component ----- */

export const EMBED_ELEMENT_NAME = 'plotlume-chart';
/** Observed attributes, in this order. */
export const EMBED_ATTRIBUTES = ['src', 'spec', 'theme', 'width', 'height', 'chrome'] as const;
export type EmbedAttribute = (typeof EMBED_ATTRIBUTES)[number];
export const EMBED_EVENTS = { render: 'plotlume:render', error: 'plotlume:error' } as const;
export const EMBED_ERROR_CODES = [
  'fetch_failed',
  'invalid_json',
  'no_spec',
  ...RENDER_ERROR_CODES,
] as const;
export type EmbedErrorCode = (typeof EMBED_ERROR_CODES)[number];

export interface EmbedRenderDetail {
  readonly type: ChartTypeV2;
  readonly width: number;
  readonly height: number;
}

export interface EmbedErrorDetail {
  readonly code: EmbedErrorCode;
  readonly message: string;
}

/** `definePlotlumeChart` in @plotlume/embed: registers the element once; no-op without customElements. */
export type DefinePlotlumeChart = (render: RenderChart, name?: string) => void;

/** File name of the script-tag bundle in `packages/embed/dist/`. */
export const EMBED_BUNDLE_FILE = 'plotlume-chart.js';

/* ----- v2 public API routes ----- */

export const V2_PUBLIC_SPEC_ROUTE = '/v2/public/charts/:opaqueId/spec';
export const V2_PUBLIC_SVG_ROUTE = '/v2/public/charts/:opaqueId/svg';
export const SVG_CONTENT_TYPE = 'image/svg+xml; charset=utf-8';

export function v2PublicSpecPath(opaqueId: string): string {
  return `/v2/public/charts/${encodeURIComponent(opaqueId)}/spec`;
}

export function v2PublicSvgPath(opaqueId: string): string {
  return `/v2/public/charts/${encodeURIComponent(opaqueId)}/svg`;
}

export interface V2PublicSpecResponse {
  readonly version: '2';
  readonly spec: ChartSpecV2;
}
