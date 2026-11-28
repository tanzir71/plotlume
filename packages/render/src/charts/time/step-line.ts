import {
  cell,
  finishChart,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  seriesColor,
  seriesLegend,
  stepPath,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Step line: 1-4 series drawn as steps (hold the value until the next x). */
export const renderStepLine: ChartRenderer = (ctx) => {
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
      { d: stepPath(points), fill: 'none', stroke: colors[i], 'stroke-width': 2 },
      item.label,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
