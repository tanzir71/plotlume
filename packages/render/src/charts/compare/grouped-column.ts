import {
  bandScale,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  seriesColor,
  seriesLegend,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Grouped column: per category, one column per series side by side. */
export const renderGroupedColumn: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'square'));
  const keys = rows.map((row) => labelAt(row, categoryKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys },
    { kind: 'linear', values: series.flatMap((item) => numbers(rows, item.key)), zero: true },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const zero = frame.yZero();
  const marks: string[] = [];
  rows.forEach((row, r) => {
    const key = keys[r] ?? '';
    const start = x.start(key);
    const inner = bandScale(
      series.map((item) => item.key),
      [start, start + x.bandwidth],
      0.08,
    );
    series.forEach((item, i) => {
      const value = numberAt(row, item.key) ?? 0;
      const top = Math.min(zero, y.map(value));
      marks.push(
        mark(
          'bar',
          'rect',
          {
            x: inner.start(item.key),
            y: top,
            width: inner.bandwidth,
            height: Math.abs(y.map(value) - zero),
            fill: colors[i],
          },
          `${key}, ${item.label}: ${fmt.value(value)}`,
        ),
      );
    });
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
