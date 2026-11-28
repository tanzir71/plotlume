import type { RendererMap } from '../../kernel/index.js';
import { renderKpi } from './kpi.js';
import { renderKpiSparkline } from './kpi-sparkline.js';
// @seam:numbers-imports

/** Renderers of the 'numbers' family. Each chart card adds one import above and one entry below. */
export const numbersRenderers: RendererMap = {
  kpi: renderKpi,
  'kpi-sparkline': renderKpiSparkline,
  // @seam:numbers-renderers
};
