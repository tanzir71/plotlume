import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  seriesColor,
  seriesLegend,
  stack,
  textOn,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** 100% stacked bar: horizontal bars, each category's series as shares of its total. */
export const renderStackedBar100: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'square'));
  const keys = rows.map((row) => labelAt(row, categoryKey));
  const stacked = stack(
    rows,
    series.map((item) => item.key),
    true,
  );
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: [0, 1], percent: true },
    { kind: 'band', keys },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const marks: string[] = [];
  stacked.forEach((segments, r) => {
    const key = keys[r] ?? '';
    for (const segment of segments) {
      const left = x.map(segment.y0);
      const width = Math.max(0, x.map(segment.y1) - left);
      const share = segment.y1 - segment.y0;
      const fill = colors[segment.index] ?? palette.focus;
      marks.push(
        mark(
          'bar',
          'rect',
          {
            x: left,
            y: y.start(key),
            width,
            height: y.bandwidth,
            fill,
            stroke: palette.background,
            'stroke-width': 1,
          },
          `${key}, ${series[segment.index]?.label ?? segment.key}: ${fmt.percent(share)}`,
        ),
      );
      if (width >= 36) {
        marks.push(
          label(ctx, fmt.percent(share), left + width / 2, y.center(key), {
            size: 'tick',
            fill: textOn(palette, fill),
            anchor: 'middle',
            middle: true,
          }),
        );
      }
    }
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
