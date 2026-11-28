/** Public entry of @plotlume/render. */
export { renderChart } from './render.js';
export { supportedTypes } from './registry.js';
export { RenderError } from '@plotlume/contracts/render-api';
export type { RenderOptions, RenderResult } from '@plotlume/contracts/render-api';
export type { ChartSpecV2, ChartTypeV2 } from '@plotlume/contracts/spec-v2';
export { toHtmlDocument } from './exports/html.js';
export { toMermaid } from './exports/mermaid.js';
export { toCanonicalJson } from './exports/json.js';
export { toEmbedSnippet } from './exports/embed-snippet.js';
export { upgradeSpecV1 } from './upgrade.js';
export { recommendCharts } from './recommend.js';
export type {
  ChartRecommendation,
  HtmlExportOptions,
  EmbedSnippetOptions,
} from '@plotlume/contracts/render-api';
// @seam:public-exports
