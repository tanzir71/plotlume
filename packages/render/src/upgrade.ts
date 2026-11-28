import type { ChartSpecV1 } from '@plotlume/contracts/chart-spec';
import type { UpgradeSpecV1 } from '@plotlume/contracts/render-api';
import type { ChartSpecV2, EncodingV2 } from '@plotlume/contracts/spec-v2';

/** Maps a stored v1 spec to the closest v2 chart type. Series colors are dropped; at most 6 series are kept. */
export const upgradeSpecV1: UpgradeSpecV1 = (spec: ChartSpecV1): ChartSpecV2 => {
  let type: ChartSpecV2['type'];
  let encoding: EncodingV2;
  switch (spec.type) {
    case 'kpi':
      type = 'kpi';
      encoding = { value: spec.valueKey };
      break;
    case 'table':
      type = 'table';
      encoding = {};
      break;
    case 'pie':
    case 'donut':
      type = spec.type;
      encoding = { category: spec.categoryKey, value: spec.valueKey };
      break;
    case 'scatter':
      type = 'scatter';
      encoding = { x: spec.xKey, y: spec.series[0]!.key };
      break;
    default: {
      const series = spec.series.slice(0, 6).map(({ key, label }) => ({ key, label }));
      const single = series.length === 1;
      if (spec.type === 'line') {
        type = single ? 'line' : 'multi-line';
        encoding = { x: spec.xKey, series };
      } else if (spec.type === 'area') {
        type = single ? 'area' : 'stacked-area';
        encoding = { x: spec.xKey, series };
      } else if (single) {
        type = 'column';
        encoding = { category: spec.xKey, value: series[0]!.key };
      } else {
        type = spec.type === 'stacked-bar' ? 'stacked-column' : 'grouped-column';
        encoding = { category: spec.xKey, series };
      }
    }
  }
  const upgraded: ChartSpecV2 = {
    version: '2',
    type,
    title: spec.title,
    description: spec.description,
    data: spec.data,
    encoding,
  };
  return {
    ...upgraded,
    ...(spec.axis === undefined ? {} : { axis: spec.axis }),
    ...(spec.legend === undefined ? {} : { legend: spec.legend }),
    ...(spec.format === undefined ? {} : { format: spec.format }),
    ...(spec.theme === undefined ? {} : { theme: spec.theme }),
  };
};
