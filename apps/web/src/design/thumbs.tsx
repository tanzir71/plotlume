import type { ChartTypeV2 } from '@plotlume/contracts/chart-catalog';
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';

import { PortableChart } from '../components/PortableChart';
import { useTheme } from '../theme/ThemeProvider';

/**
 * Chart type thumbnails (planner-owned): the type's fixture drawn by the real renderer without
 * axes, legend, annotations or chrome. Used by the landing grid, chart type pages and the studio.
 */
export const THUMB_WIDTH = 240;
export const THUMB_HEIGHT = 150;

export function thumbnailSpec(type: ChartTypeV2): ChartSpecV2 {
  const {
    annotations: _annotations,
    references: _references,
    source: _source,
    ...spec
  } = FIXTURES_V2[type].spec;
  return {
    ...spec,
    axis: { x: { show: false, showGrid: false }, y: { show: false, showGrid: false } },
    legend: { show: false, position: 'top' },
  };
}

/** Renders at the fixed 240×150 thumbnail size; `.pl-thumb svg` scales it to the cell width. */
export function ChartThumb({ type }: { type: ChartTypeV2 }) {
  const { resolvedTheme } = useTheme();
  return (
    <div className="pl-thumb" aria-hidden="true">
      <PortableChart
        spec={thumbnailSpec(type)}
        theme={resolvedTheme}
        width={THUMB_WIDTH}
        height={THUMB_HEIGHT}
        chrome="plot"
        idPrefix={`thumb-${type}`}
      />
    </div>
  );
}
