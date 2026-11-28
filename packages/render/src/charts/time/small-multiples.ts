import {
  cell,
  distinctLabels,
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

/** Small multiples: one small line chart per group, sharing the y domain, in a grid. */
export const renderSmallMultiples: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const groupKey = spec.encoding.group!;
  const groups = distinctLabels(rows, groupKey);
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const columns = groups.length <= 4 ? Math.min(2, groups.length) : 3;
  const gridRows = Math.ceil(groups.length / columns);
  const gap = 16;
  const panelWidth = (plot.width - gap * (columns - 1)) / columns;
  const panelHeight = (plot.height - gap * (gridRows - 1)) / gridRows;
  const allY = numbers(rows, yKey);
  const parts: string[] = [];
  groups.forEach((group, g) => {
    const px = plot.x + (g % columns) * (panelWidth + gap);
    const py = plot.y + Math.floor(g / columns) * (panelHeight + gap);
    const groupRows = rows.filter((row) => labelAt(row, groupKey) === group);
    parts.push(label(ctx, group, px, py + 12, { size: 'label', tone: 'text' }));
    const frame = xyFrame(
      ctx,
      { x: px, y: py + 18, width: panelWidth, height: panelHeight - 18 },
      { kind: 'auto', values: groupRows.map((row) => cell(row, xKey)) },
      { kind: 'linear', values: allY },
    );
    const y = frame.yLinear();
    const points: Point[] = [];
    for (const row of groupRows) {
      const x = frame.xPos(cell(row, xKey));
      const value = numberAt(row, yKey);
      if (x !== null && value !== null) points.push([x, y.map(value)]);
    }
    parts.push(
      frame.grid,
      mark(
        'line',
        'path',
        {
          d: linePath(points),
          fill: 'none',
          stroke: palette.categorical[0],
          'stroke-width': 2,
          'stroke-linejoin': 'round',
        },
        group,
      ),
      frame.axes,
    );
  });
  return finishChart(ctx, [layout.legend, ...parts]);
};
