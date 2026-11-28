import {
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  seriesColor,
  seriesLegend,
  stack,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Stacked column: per category, series stacked from zero in series order (first at the bottom). */
export const renderStackedColumn: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'square'));
  const keys = rows.map((row) => labelAt(row, categoryKey));
  const stacked = stack(
    rows,
    series.map((item) => item.key),
  );
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys },
    {
      kind: 'linear',
      values: stacked.flatMap((segments) => segments.flatMap((s) => [s.y0, s.y1])),
      zero: true,
    },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const marks: string[] = [];
  stacked.forEach((segments, r) => {
    const key = keys[r] ?? '';
    for (const segment of segments) {
      const top = y.map(segment.y1);
      marks.push(
        mark(
          'bar',
          'rect',
          {
            x: x.start(key),
            y: top,
            width: x.bandwidth,
            height: Math.max(0, y.map(segment.y0) - top),
            fill: colors[segment.index],
            stroke: palette.background,
            'stroke-width': 1,
          },
          `${key}, ${series[segment.index]?.label ?? segment.key}: ${fmt.value(segment.value)}`,
        ),
      );
    }
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
