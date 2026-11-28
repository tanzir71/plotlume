import {
  cell,
  finishChart,
  label,
  layoutPlot,
  linePath,
  mark,
  measureText,
  numberAt,
  numbers,
  seriesColor,
  truncate,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Multi-line: 2-6 series over x, each labelled at its last point instead of a legend. */
export const renderMultiLine: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, []);
  const names = series.map((item) => truncate(item.label, 96, 12));
  const labelWidth = Math.max(...names.map((name) => measureText(name, 12))) + 10;
  const area = { ...layout.plot, width: layout.plot.width - labelWidth };
  const frame = xyFrame(
    ctx,
    area,
    { kind: 'auto', values: rows.map((row) => cell(row, xKey)) },
    { kind: 'linear', values: series.flatMap((item) => numbers(rows, item.key)) },
  );
  const y = frame.yLinear();
  const marks: string[] = [];
  const ends: { y: number; x: number; index: number }[] = [];
  series.forEach((item, i) => {
    const points: Point[] = [];
    for (const row of rows) {
      const px = frame.xPos(cell(row, xKey));
      const value = numberAt(row, item.key);
      if (px !== null && value !== null) points.push([px, y.map(value)]);
    }
    marks.push(
      mark(
        'line',
        'path',
        {
          d: linePath(points),
          fill: 'none',
          stroke: colors[i],
          'stroke-width': 2,
          'stroke-linejoin': 'round',
          'stroke-linecap': 'round',
        },
        item.label,
      ),
    );
    const last = points[points.length - 1];
    if (last !== undefined) ends.push({ x: last[0], y: last[1], index: i });
  });
  // End labels: sorted top to bottom, pushed apart to at least 14 px.
  ends.sort((a, b) => a.y - b.y || a.index - b.index);
  let previous = -Infinity;
  const labels = ends.map((end) => {
    const labelY = Math.max(end.y, previous + 14);
    previous = labelY;
    return label(ctx, names[end.index] ?? '', end.x + 8, labelY, {
      size: 'label',
      fill: colors[end.index] ?? palette.text,
      middle: true,
    });
  });
  return finishChart(ctx, [frame.grid, ...marks, frame.axes, frame.overlays, ...labels]);
};
