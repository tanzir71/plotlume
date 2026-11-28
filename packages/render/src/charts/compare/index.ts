import type { RendererMap } from '../../kernel/index.js';
import { renderColumn } from './column.js';
import { renderBar } from './bar.js';
// @seam:compare-imports

/** Renderers of the 'compare' family. Each chart card adds one import above and one entry below. */
export const compareRenderers: RendererMap = {
  column: renderColumn,
  bar: renderBar,
  // @seam:compare-renderers
};
