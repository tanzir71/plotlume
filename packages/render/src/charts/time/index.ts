import type { RendererMap } from '../../kernel/index.js';
import { renderArea } from './area.js';
import { renderBump } from './bump.js';
import { renderLine } from './line.js';
import { renderMultiLine } from './multi-line.js';
import { renderSlope } from './slope.js';
import { renderSmallMultiples } from './small-multiples.js';
import { renderStackedArea } from './stacked-area.js';
import { renderStepLine } from './step-line.js';
import { renderColumnLine } from './column-line.js';
// @seam:time-imports

/** Renderers of the 'time' family. Each chart card adds one import above and one entry below. */
export const timeRenderers: RendererMap = {
  line: renderLine,
  'multi-line': renderMultiLine,
  area: renderArea,
  'stacked-area': renderStackedArea,
  'step-line': renderStepLine,
  slope: renderSlope,
  bump: renderBump,
  'small-multiples': renderSmallMultiples,
  'column-line': renderColumnLine,
  // @seam:time-renderers
};
