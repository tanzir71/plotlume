import type { RendererMap } from '../../kernel/index.js';
import { renderScatter } from './scatter.js';
import { renderBubble } from './bubble.js';
import { renderConnectedScatter } from './connected-scatter.js';
// @seam:relationship-imports

/** Renderers of the 'relationship' family. Each chart card adds one import above and one entry below. */
export const relationshipRenderers: RendererMap = {
  scatter: renderScatter,
  bubble: renderBubble,
  'connected-scatter': renderConnectedScatter,
  // @seam:relationship-renderers
};
