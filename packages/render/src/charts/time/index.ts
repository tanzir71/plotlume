import type { RendererMap } from '../../kernel/index.js';
import { renderLine } from './line.js';
// @seam:time-imports

/** Renderers of the 'time' family. Each chart card adds one import above and one entry below. */
export const timeRenderers: RendererMap = {
  line: renderLine,
  // @seam:time-renderers
};
