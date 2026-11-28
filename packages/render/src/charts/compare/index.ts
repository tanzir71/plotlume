import type { RendererMap } from '../../kernel/index.js';
import { renderColumn } from './column.js';
import { renderBar } from './bar.js';
import { renderGroupedColumn } from './grouped-column.js';
// @seam:compare-imports

/** Renderers of the 'compare' family. Each chart card adds one import above and one entry below. */
export const compareRenderers: RendererMap = {
  column: renderColumn,
  bar: renderBar,
  'grouped-column': renderGroupedColumn,
  // @seam:compare-renderers
};
