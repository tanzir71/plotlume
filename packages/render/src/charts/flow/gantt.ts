import {
  cell,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Gantt: one bar per task from its start date to its end date, tasks top to bottom in data order. */
export const renderGantt: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const labelKey = spec.encoding.label!;
  const startKey = spec.encoding.start!;
  const endKey = spec.encoding.end!;
  const layout = layoutPlot(ctx, []);
  const keys = rows.map((row) => labelAt(row, labelKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'auto', values: rows.flatMap((row) => [cell(row, startKey), cell(row, endKey)]) },
    { kind: 'band', keys },
  );
  const y = frame.yBand();
  const marks: string[] = [];
  rows.forEach((row, r) => {
    const a = frame.xPos(cell(row, startKey));
    const b = frame.xPos(cell(row, endKey));
    if (a === null || b === null) return;
    const key = keys[r] ?? '';
    marks.push(
      mark(
        'bar',
        'rect',
        {
          x: Math.min(a, b),
          y: y.start(key),
          width: Math.max(2, Math.abs(b - a)),
          height: y.bandwidth,
          rx: 2,
          fill: palette.categorical[0],
        },
        `${key}: ${labelAt(row, startKey)} to ${labelAt(row, endKey)}`,
      ),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
