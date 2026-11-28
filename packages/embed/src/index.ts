/** Public entry of @plotlume/embed. Importing it registers <plotlume-chart> in browsers. */
export { EMBED_ELEMENT_NAME, EMBED_EVENTS } from '@plotlume/contracts/render-api';
import { renderChart } from '@plotlume/render';

import { definePlotlumeChart } from './element.js';

export { createPlotlumeChartElement, definePlotlumeChart } from './element.js';
definePlotlumeChart(renderChart);
// @seam:embed-entry
