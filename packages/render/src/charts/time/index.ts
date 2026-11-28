import type { RendererMap } from '../../kernel/index.js';
import { renderLine } from './line.js';
import { renderMultiLine } from './multi-line.js';
// @seam:time-imports

/** Renderers of the 'time' family. Each chart card adds one import above and one entry below. */
export const timeRenderers: RendererMap = {
  line: renderLine,
  'multi-line': renderMultiLine,
  // @seam:time-renderers
};
