import {
  areaPath,
  distinctLabels,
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

/** Ridgeline: one density curve per category on a shared x axis, rows overlapping upward. */
export const renderRidgeline: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const categories = distinctLabels(rows, categoryKey);
  const [min, max] = extent(numbers(rows, valueKey));
  const pad = (max - min) * 0.1 || 1;
  const domain = [min - pad, max + pad] as const;
  const curves = categories.map((category) =>
    kde(
      rows
        .filter((row) => labelAt(row, categoryKey) === category)
        .map((row) => numberAt(row, valueKey))
        .filter((v): v is number => v !== null),
      48,
      domain,
    ),
  );
  const peak = Math.max(1e-9, ...curves.flatMap((curve) => curve.map((p) => p.density)));
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: [domain[0], domain[1]] },
    { kind: 'band', keys: categories },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const marks = categories.map((category, i) => {
    const base = y.start(category) + y.bandwidth;
    const height = Math.min(y.bandwidth * 1.6, base - frame.plot.y);
    const top: Point[] = (curves[i] ?? []).map((p) => [
      x.map(p.x),
      base - (p.density / peak) * height,
    ]);
    const bottom: Point[] = top.map(([px]) => [px, base]);
    return mark(
      'area',
      'path',
      {
        d: areaPath(top, bottom),
        fill: palette.categorical[0],
        stroke: palette.background,
        'stroke-width': 1.5,
      },
      category,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
