import type { RendererMap } from '../../kernel/index.js';
import { renderScatter } from './scatter.js';
import { renderBubble } from './bubble.js';
import { renderConnectedScatter } from './connected-scatter.js';
import { renderHeatmap } from './heatmap.js';
import { renderScatterTrend } from './scatter-trend.js';
// @seam:relationship-imports

/** Renderers of the 'relationship' family. Each chart card adds one import above and one entry below. */
export const relationshipRenderers: RendererMap = {
  scatter: renderScatter,
  bubble: renderBubble,
  'connected-scatter': renderConnectedScatter,
  heatmap: renderHeatmap,
  'scatter-trend': renderScatterTrend,
  // @seam:relationship-renderers
};
