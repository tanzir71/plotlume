import type { RendererMap } from '../../kernel/index.js';
import { renderHistogram } from './histogram.js';
import { renderBoxPlot } from './box-plot.js';
import { renderBeeswarm } from './beeswarm.js';
import { renderRidgeline } from './ridgeline.js';
// @seam:distribution-imports

/** Renderers of the 'distribution' family. Each chart card adds one import above and one entry below. */
export const distributionRenderers: RendererMap = {
  histogram: renderHistogram,
  'box-plot': renderBoxPlot,
  beeswarm: renderBeeswarm,
  ridgeline: renderRidgeline,
  // @seam:distribution-renderers
};
