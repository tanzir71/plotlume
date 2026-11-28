import {
  areaPath,
  cell,
  finishChart,
  layoutPlot,
  mark,
  seriesColor,
  seriesLegend,
  stack,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Stacked area: 2-6 series stacked from zero in series order (first series at the bottom). */
export const renderStackedArea: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const series = spec.encoding.series!;
  const keys = series.map((item) => item.key);
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'square'));
  const stacked = stack(rows, keys);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'auto', values: rows.map((row) => cell(row, xKey)) },
    {
      kind: 'linear',
      values: stacked.flatMap((segments) => segments.flatMap((s) => [s.y0, s.y1])),
      zero: true,
    },
  );
  const y = frame.yLinear();
  const marks = series.map((item, i) => {
    const top: Point[] = [];
    const bottom: Point[] = [];
    rows.forEach((row, r) => {
      const px = frame.xPos(cell(row, xKey));
      const segment = stacked[r]?.[i];
      if (px === null || segment === undefined) return;
      top.push([px, y.map(segment.y1)]);
      bottom.push([px, y.map(segment.y0)]);
    });
    return mark(
      'area',
      'path',
      { d: areaPath(top, bottom), fill: colors[i], stroke: palette.background, 'stroke-width': 1 },
      item.label,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
