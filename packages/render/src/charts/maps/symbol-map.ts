import {
  cell,
  el,
  finishChart,
  fitGeography,
  getGeography,
  layoutPlot,
  mark,
  matchRegion,
  numberAt,
  numbers,
  sqrtScale,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Symbol map: base map in a neutral fill, one circle per matched row sized by the size column. */
export const renderSymbolMap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const regionKey = spec.encoding.region!;
  const sizeKey = spec.encoding.size!;
  const geography = getGeography(spec.options?.geography ?? 'us-states');
  const layout = layoutPlot(ctx, []);
  const fit = fitGeography(geography, layout.plot);
  const base = geography.shapes.map((shape) =>
    el('path', {
      d: shape.d,
      fill: palette.muted,
      stroke: palette.background,
      'stroke-width': 0.75,
      'vector-effect': 'non-scaling-stroke',
    }),
  );
  const maxRadius = Math.min(30, Math.min(layout.plot.width, layout.plot.height) / 12);
  const radius = sqrtScale(numbers(rows, sizeKey), [2, maxRadius]);
  const symbols = rows
    .map((row, index) => ({
      shape: matchRegion(geography, cell(row, regionKey)),
      size: numberAt(row, sizeKey),
      index,
    }))
    .filter((item) => item.shape !== undefined && item.size !== null)
    .sort((a, b) => (b.size ?? 0) - (a.size ?? 0) || a.index - b.index)
    .map((item) => {
      const [cx, cy] = fit.project(item.shape!.cx, item.shape!.cy);
      return mark(
        'symbol',
        'circle',
        {
          cx,
          cy,
          r: radius(item.size!),
          fill: palette.categorical[0],
          stroke: palette.background,
          'stroke-width': 1,
        },
        `${item.shape!.name}: ${fmt.value(item.size!)}`,
      );
    });
  return finishChart(ctx, [layout.legend, el('g', { transform: fit.transform }, base), ...symbols]);
};
