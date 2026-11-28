import {
  el,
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

/** Dot plot: one row per label on a shared value axis, one dot per series. */
export const renderDotPlot: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const labelKey = spec.encoding.label!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'dot'));
  const keys = rows.map((row) => labelAt(row, labelKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: series.flatMap((item) => numbers(rows, item.key)) },
    { kind: 'band', keys },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const guides: string[] = [];
  const dots: string[] = [];
  rows.forEach((row, r) => {
    const key = keys[r] ?? '';
    const cy = y.center(key);
    guides.push(
      el('line', {
        x1: frame.plot.x,
        y1: cy,
        x2: frame.plot.x + frame.plot.width,
        y2: cy,
        stroke: palette.grid,
        'stroke-width': 1,
      }),
    );
    series.forEach((item, i) => {
      const value = numberAt(row, item.key);
      if (value === null) return;
      dots.push(
        mark(
          'dot',
          'circle',
          {
            cx: x.map(value),
            cy,
            r: 5.5,
            fill: colors[i],
            stroke: palette.background,
            'stroke-width': 1.5,
          },
          `${key}, ${item.label}: ${fmt.value(value)}`,
        ),
      );
    });
  });
  return finishChart(ctx, [
    layout.legend,
    frame.grid,
    ...guides,
    ...dots,
    frame.axes,
    frame.overlays,
  ]);
};
