import {
  areaPath,
  boxStats,
  distinctLabels,
  el,
  extent,
  finishChart,
  kde,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Violin: per category, a mirrored density shape on a shared value axis, with a median tick. */
export const renderViolin: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const categories = distinctLabels(rows, categoryKey);
  const groups = categories.map((category) =>
    rows
      .filter((row) => labelAt(row, categoryKey) === category)
      .map((row) => numberAt(row, valueKey))
      .filter((v): v is number => v !== null),
  );
  const curves = groups.map((values) => kde(values, 48));
  const [lo, hi] = extent([
    ...numbers(rows, valueKey),
    ...curves.flatMap((curve) => curve.map((p) => p.x)),
  ]);
  const peak = Math.max(1e-9, ...curves.flatMap((curve) => curve.map((p) => p.density)));
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys: categories },
    { kind: 'linear', values: [lo, hi] },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const marks: string[] = [];
  categories.forEach((category, i) => {
    const cx = x.center(category);
    const half = Math.min(x.bandwidth, 120) / 2;
    const right: Point[] = (curves[i] ?? []).map((p) => [
      cx + (p.density / peak) * half,
      y.map(p.x),
    ]);
    const left: Point[] = (curves[i] ?? []).map((p) => [
      cx - (p.density / peak) * half,
      y.map(p.x),
    ]);
    const median = boxStats(groups[i] ?? []).median;
    marks.push(
      mark(
        'area',
        'path',
        {
          d: areaPath(right, left),
          fill: palette.areaFill,
          stroke: palette.categorical[0],
          'stroke-width': 1.5,
        },
        `${category}: median ${fmt.value(median)}`,
      ),
      el('line', {
        x1: cx - half / 3,
        y1: y.map(median),
        x2: cx + half / 3,
        y2: y.map(median),
        stroke: palette.categorical[0],
        'stroke-width': 2.5,
      }),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
