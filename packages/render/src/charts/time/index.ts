import type { RendererMap } from '../../kernel/index.js';
import { renderArea } from './area.js';
import { renderLine } from './line.js';
import { renderMultiLine } from './multi-line.js';
// @seam:time-imports

/** Renderers of the 'time' family. Each chart card adds one import above and one entry below. */
export const timeRenderers: RendererMap = {
  line: renderLine,
  'multi-line': renderMultiLine,
  area: renderArea,
  // @seam:time-renderers
};
