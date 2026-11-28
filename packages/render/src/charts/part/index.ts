import type { RendererMap } from '../../kernel/index.js';
import { renderPie } from './pie.js';
import { renderDonut } from './donut.js';
import { renderTreemap } from './treemap.js';
import { renderWaffle } from './waffle.js';
import { renderSunburst } from './sunburst.js';
// @seam:part-imports

/** Renderers of the 'part' family. Each chart card adds one import above and one entry below. */
export const partRenderers: RendererMap = {
  pie: renderPie,
  donut: renderDonut,
  treemap: renderTreemap,
  waffle: renderWaffle,
  sunburst: renderSunburst,
  // @seam:part-renderers
};
