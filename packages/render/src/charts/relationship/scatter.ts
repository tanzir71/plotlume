import {
  categoryColor,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Scatter: one dot per row with numeric x and y. Rows with a null x or y are skipped. */
export const renderScatter: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const labelKey = spec.encoding.label;
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: numbers(rows, xKey) },
    { kind: 'linear', values: numbers(rows, yKey) },
  );
  const x = frame.xLinear();
  const y = frame.yLinear();
  const marks: string[] = [];
  rows.forEach((row, i) => {
    const vx = numberAt(row, xKey);
    const vy = numberAt(row, yKey);
    if (vx === null || vy === null) return;
    const name = labelKey === undefined ? '' : labelAt(row, labelKey);
    const fill = spec.highlight ? categoryColor(spec, palette, name, i) : palette.categorical[0]!;
    const tooltip = `${name === '' ? '' : `${name}: `}${fmt.value(vx)}, ${fmt.value(vy)}`;
    marks.push(
      mark(
        'dot',
        'circle',
        {
          cx: x.map(vx),
          cy: y.map(vy),
          r: 4.5,
          fill,
          stroke: palette.background,
          'stroke-width': 1,
        },
        tooltip,
      ),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
