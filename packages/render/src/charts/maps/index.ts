import type { RendererMap } from '../../kernel/index.js';
import { renderChoropleth } from './choropleth.js';
import { renderSymbolMap } from './symbol-map.js';
import { renderTileGridMap } from './tile-grid-map.js';
import { renderHexMap } from './hex-map.js';
// @seam:maps-imports

/** Renderers of the 'maps' family. Each chart card adds one import above and one entry below. */
export const mapsRenderers: RendererMap = {
  choropleth: renderChoropleth,
  'symbol-map': renderSymbolMap,
  'tile-grid-map': renderTileGridMap,
  'hex-map': renderHexMap,
  // @seam:maps-renderers
};
