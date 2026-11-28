import {
  bins,
  finishChart,
  layoutPlot,
  mark,
  numbers,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Histogram: `options.bins` (default 10) equal-width bins of the value column, one bar per bin. */
export const renderHistogram: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const valueKey = spec.encoding.value!;
  const groups = bins(numbers(rows, valueKey), spec.options?.bins ?? 10);
  const layout = layoutPlot(ctx, []);
  const first = groups[0]!;
  const last = groups[groups.length - 1]!;
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: [first.x0, last.x1] },
    { kind: 'linear', values: groups.map((group) => group.count), zero: true },
  );
  const x = frame.xLinear();
  const y = frame.yLinear();
  const zero = frame.yZero();
  const marks = groups.map((group) => {
    const left = x.map(group.x0) + 0.5;
    const width = Math.max(0, x.map(group.x1) - x.map(group.x0) - 1);
    const top = y.map(group.count);
    return mark(
      'bar',
      'rect',
      { x: left, y: top, width, height: zero - top, fill: palette.categorical[0] },
      `${fmt.value(group.x0)} to ${fmt.value(group.x1)}: ${group.count}`,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
