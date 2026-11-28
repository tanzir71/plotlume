import type { RendererMap } from '../../kernel/index.js';
import { renderColumn } from './column.js';
import { renderBar } from './bar.js';
import { renderGroupedColumn } from './grouped-column.js';
import { renderStackedColumn } from './stacked-column.js';
import { renderStackedBar100 } from './stacked-bar-100.js';
import { renderDivergingBar } from './diverging-bar.js';
import { renderDotPlot } from './dot-plot.js';
import { renderLollipop } from './lollipop.js';
import { renderDumbbell } from './dumbbell.js';
// @seam:compare-imports

/** Renderers of the 'compare' family. Each chart card adds one import above and one entry below. */
export const compareRenderers: RendererMap = {
  column: renderColumn,
  bar: renderBar,
  'grouped-column': renderGroupedColumn,
  'stacked-column': renderStackedColumn,
  'stacked-bar-100': renderStackedBar100,
  'diverging-bar': renderDivergingBar,
  'dot-plot': renderDotPlot,
  lollipop: renderLollipop,
  dumbbell: renderDumbbell,
  // @seam:compare-renderers
};
