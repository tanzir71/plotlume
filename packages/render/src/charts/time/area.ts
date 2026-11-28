import {
  areaPath,
  cell,
  finishChart,
  layoutPlot,
  linePath,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Area: one series as a filled area from the zero baseline, with its line on top. */
export const renderArea: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const item = spec.encoding.series![0]!;
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'auto', values: rows.map((row) => cell(row, xKey)) },
    { kind: 'linear', values: numbers(rows, item.key), zero: true },
  );
  const y = frame.yLinear();
  const zero = frame.yZero();
  const top: Point[] = [];
  for (const row of rows) {
    const px = frame.xPos(cell(row, xKey));
    const value = numberAt(row, item.key);
    if (px !== null && value !== null) top.push([px, y.map(value)]);
  }
  const bottom: Point[] = top.map(([px]) => [px, zero]);
  const marks = [
    mark('area', 'path', { d: areaPath(top, bottom), fill: palette.areaFill }, item.label),
    mark(
      'line',
      'path',
      {
        d: linePath(top),
        fill: 'none',
        stroke: palette.categorical[0],
        'stroke-width': 2,
        'stroke-linejoin': 'round',
      },
      item.label,
    ),
  ];
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
