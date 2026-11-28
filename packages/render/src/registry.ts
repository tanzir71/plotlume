import { CHART_TYPES_V2, type ChartTypeV2 } from '@plotlume/contracts/chart-catalog';

import { compareRenderers } from './charts/compare/index.js';
import { distributionRenderers } from './charts/distribution/index.js';
import { flowRenderers } from './charts/flow/index.js';
import { mapsRenderers } from './charts/maps/index.js';
import { numbersRenderers } from './charts/numbers/index.js';
import { partRenderers } from './charts/part/index.js';
import { relationshipRenderers } from './charts/relationship/index.js';
import { timeRenderers } from './charts/time/index.js';
import type { ChartRenderer, RendererMap } from './kernel/index.js';

/** All family renderer maps merged. Planner-owned: chart cards only edit their family index. */
export const RENDERERS: RendererMap = {
  ...timeRenderers,
  ...compareRenderers,
  ...partRenderers,
  ...distributionRenderers,
  ...relationshipRenderers,
  ...flowRenderers,
  ...mapsRenderers,
  ...numbersRenderers,
};

export function getRenderer(type: ChartTypeV2): ChartRenderer | undefined {
  return RENDERERS[type];
}

/** Chart types that have a renderer, in catalog order. */
export function supportedTypes(): ChartTypeV2[] {
  return CHART_TYPES_V2.filter((type) => RENDERERS[type] !== undefined);
}
