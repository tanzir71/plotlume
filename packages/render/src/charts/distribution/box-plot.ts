import {
  boxStats,
  distinctLabels,
  el,
  finishChart,
  labelAt,
  layoutPlot,
  markGroup,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Box plot: per category, whiskers from min to max, a box from Q1 to Q3 and a median line. */
export const renderBoxPlot: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const categories = distinctLabels(rows, categoryKey);
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys: categories },
    { kind: 'linear', values: numbers(rows, valueKey) },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const stroke = palette.categorical[0]!;
  const marks = categories.map((category) => {
    const values = rows
      .filter((row) => labelAt(row, categoryKey) === category)
      .map((row) => numberAt(row, valueKey))
      .filter((v): v is number => v !== null);
    const stats = boxStats(values);
    const width = Math.min(x.bandwidth, 56);
    const cx = x.center(category);
    const left = cx - width / 2;
    const parts = [
      el('line', {
        x1: cx,
        y1: y.map(stats.min),
        x2: cx,
        y2: y.map(stats.q1),
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: cx,
        y1: y.map(stats.q3),
        x2: cx,
        y2: y.map(stats.max),
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: cx - width / 4,
        y1: y.map(stats.min),
        x2: cx + width / 4,
        y2: y.map(stats.min),
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: cx - width / 4,
        y1: y.map(stats.max),
        x2: cx + width / 4,
        y2: y.map(stats.max),
        stroke,
        'stroke-width': 1.5,
      }),
      el('rect', {
        x: left,
        y: y.map(stats.q3),
        width,
        height: Math.max(1, y.map(stats.q1) - y.map(stats.q3)),
        fill: palette.areaFill,
        stroke,
        'stroke-width': 1.5,
      }),
      el('line', {
        x1: left,
        y1: y.map(stats.median),
        x2: left + width,
        y2: y.map(stats.median),
        stroke,
        'stroke-width': 2.5,
      }),
    ];
    const tooltip = `${category}: median ${fmt.value(stats.median)}, Q1 ${fmt.value(stats.q1)}, Q3 ${fmt.value(stats.q3)}, range ${fmt.value(stats.min)} to ${fmt.value(stats.max)}`;
    return markGroup('box', {}, parts, tooltip);
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
