import type { RendererMap } from '../../kernel/index.js';
import { renderWaterfall } from './waterfall.js';
import { renderSankey } from './sankey.js';
// @seam:flow-imports

/** Renderers of the 'flow' family. Each chart card adds one import above and one entry below. */
export const flowRenderers: RendererMap = {
  waterfall: renderWaterfall,
  sankey: renderSankey,
  // @seam:flow-renderers
};
