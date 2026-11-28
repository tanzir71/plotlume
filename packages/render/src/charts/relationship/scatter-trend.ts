import {
  extent,
  finishChart,
  layoutPlot,
  linearRegression,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Scatter + trend: scatter dots plus a least-squares line across the x range of the data. */
export const renderScatterTrend: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: numbers(rows, xKey) },
    { kind: 'linear', values: numbers(rows, yKey) },
  );
  const x = frame.xLinear();
  const y = frame.yLinear();
  const data: Point[] = [];
  for (const row of rows) {
    const vx = numberAt(row, xKey);
    const vy = numberAt(row, yKey);
    if (vx !== null && vy !== null) data.push([vx, vy]);
  }
  const marks = data.map(([vx, vy]) =>
    mark(
      'dot',
      'circle',
      {
        cx: x.map(vx),
        cy: y.map(vy),
        r: 4.5,
        fill: palette.categorical[0],
        stroke: palette.background,
        'stroke-width': 1,
      },
      `${fmt.value(vx)}, ${fmt.value(vy)}`,
    ),
  );
  const { slope, intercept } = linearRegression(data);
  const [x0, x1] = extent(data.map(([vx]) => vx));
  const top = frame.plot.y;
  const bottom = frame.plot.y + frame.plot.height;
  const clamp = (value: number): number => Math.min(bottom, Math.max(top, value));
  marks.push(
    mark(
      'trend',
      'line',
      {
        x1: x.map(x0),
        y1: clamp(y.map(slope * x0 + intercept)),
        x2: x.map(x1),
        y2: clamp(y.map(slope * x1 + intercept)),
        stroke: palette.textSecondary,
        'stroke-width': 1.5,
        'stroke-dasharray': '6 4',
      },
      `Trend: slope ${fmt.value(slope)}`,
    ),
  );
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
