import type { RendererMap } from '../../kernel/index.js';
import { renderPie } from './pie.js';
// @seam:part-imports

/** Renderers of the 'part' family. Each chart card adds one import above and one entry below. */
export const partRenderers: RendererMap = {
  pie: renderPie,
  // @seam:part-renderers
};
