import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  linePath,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Connected scatter: points in data order joined by a line; first and last point labelled. */
export const renderConnectedScatter: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const labelKey = spec.encoding.label!;
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: numbers(rows, xKey) },
    { kind: 'linear', values: numbers(rows, yKey) },
  );
  const x = frame.xLinear();
  const y = frame.yLinear();
  const points: { point: Point; name: string; vx: number; vy: number }[] = [];
  for (const row of rows) {
    const vx = numberAt(row, xKey);
    const vy = numberAt(row, yKey);
    if (vx !== null && vy !== null)
      points.push({ point: [x.map(vx), y.map(vy)], name: labelAt(row, labelKey), vx, vy });
  }
  const color = palette.categorical[0]!;
  const marks = [
    mark('line', 'path', {
      d: linePath(points.map((p) => p.point)),
      fill: 'none',
      stroke: color,
      'stroke-width': 1.5,
      'stroke-linejoin': 'round',
    }),
  ];
  points.forEach((p, i) => {
    marks.push(
      mark(
        'dot',
        'circle',
        {
          cx: p.point[0],
          cy: p.point[1],
          r: 4,
          fill: color,
          stroke: palette.background,
          'stroke-width': 1.5,
        },
        `${p.name}: ${fmt.value(p.vx)}, ${fmt.value(p.vy)}`,
      ),
    );
    if (i === 0 || i === points.length - 1)
      marks.push(
        label(ctx, p.name, p.point[0] + 8, p.point[1] - 8, { size: 'label', tone: 'text' }),
      );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
