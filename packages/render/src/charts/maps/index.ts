import type { RendererMap } from '../../kernel/index.js';
import { renderChoropleth } from './choropleth.js';
// @seam:maps-imports

/** Renderers of the 'maps' family. Each chart card adds one import above and one entry below. */
export const mapsRenderers: RendererMap = {
  choropleth: renderChoropleth,
  // @seam:maps-renderers
};
