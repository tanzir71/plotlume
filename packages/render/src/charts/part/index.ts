import type { RendererMap } from '../../kernel/index.js';
import { renderPie } from './pie.js';
import { renderDonut } from './donut.js';
// @seam:part-imports

/** Renderers of the 'part' family. Each chart card adds one import above and one entry below. */
export const partRenderers: RendererMap = {
  pie: renderPie,
  donut: renderDonut,
  // @seam:part-renderers
};
