import type { RendererMap } from '../../kernel/index.js';
import { renderKpi } from './kpi.js';
import { renderKpiSparkline } from './kpi-sparkline.js';
import { renderBullet } from './bullet.js';
import { renderTable } from './table.js';
import { renderCalendarHeatmap } from './calendar-heatmap.js';
// @seam:numbers-imports

/** Renderers of the 'numbers' family. Each chart card adds one import above and one entry below. */
export const numbersRenderers: RendererMap = {
  kpi: renderKpi,
  'kpi-sparkline': renderKpiSparkline,
  bullet: renderBullet,
  table: renderTable,
  'calendar-heatmap': renderCalendarHeatmap,
  // @seam:numbers-renderers
};
