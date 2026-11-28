import {
  RenderError,
  type RenderChart,
  type RenderOptions,
  type RenderResult,
} from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

import { createContext } from './kernel/index.js';
import { getRenderer } from './registry.js';

/**
 * Validates `spec` against chart spec v2 and renders it to an SVG string.
 * Throws RenderError with code 'invalid_spec', 'invalid_options' or 'unsupported_type'.
 */
export const renderChart: RenderChart = (
  spec: unknown,
  options: RenderOptions = {},
): RenderResult => {
  const parsed = chartSpecV2Schema.safeParse(spec);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (issue) => `${issue.path.join('.') || 'spec'}: ${issue.message}`,
    );
    throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec', issues);
  }
  const ctx = createContext(parsed.data, options);
  const renderer = getRenderer(parsed.data.type);
  if (!renderer)
    throw new RenderError('unsupported_type', `No renderer for chart type "${parsed.data.type}"`);
  return { svg: renderer(ctx), width: ctx.width, height: ctx.height, type: parsed.data.type };
};
