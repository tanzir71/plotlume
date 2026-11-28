import {
  cell,
  finishChart,
  layoutPlot,
  linePath,
  mark,
  numberAt,
  numbers,
  seriesColor,
  seriesLegend,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Line: one series over x. Straight segments; null cells break nothing (they are skipped). */
export const renderLine: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'line'));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'auto', values: rows.map((row) => cell(row, xKey)) },
    { kind: 'linear', values: series.flatMap((item) => numbers(rows, item.key)) },
  );
  const y = frame.yLinear();
  const marks = series.map((item, i) => {
    const points: Point[] = [];
    for (const row of rows) {
      const px = frame.xPos(cell(row, xKey));
      const value = numberAt(row, item.key);
      if (px !== null && value !== null) points.push([px, y.map(value)]);
    }
    return mark(
      'line',
      'path',
      {
        d: linePath(points),
        fill: 'none',
        stroke: colors[i],
        'stroke-width': 2,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      },
      item.label,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
