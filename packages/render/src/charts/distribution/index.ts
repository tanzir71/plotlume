import type { RendererMap } from '../../kernel/index.js';
import { renderHistogram } from './histogram.js';
// @seam:distribution-imports

/** Renderers of the 'distribution' family. Each chart card adds one import above and one entry below. */
export const distributionRenderers: RendererMap = {
  histogram: renderHistogram,
  // @seam:distribution-renderers
};
