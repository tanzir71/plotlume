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

/** Lollipop: horizontal stem from zero to the value, with a dot at the end, in data order. */
export const renderLollipop: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const labelKey = spec.encoding.label!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const keys = rows.map((row) => labelAt(row, labelKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: numbers(rows, valueKey), zero: true },
    { kind: 'band', keys },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const zero = frame.xZero();
  const marks: string[] = [];
  rows.forEach((row, r) => {
    const key = keys[r] ?? '';
    const value = numberAt(row, valueKey) ?? 0;
    const color = spec.highlight ? categoryColor(spec, palette, key, r) : palette.categorical[0]!;
    const cy = y.center(key);
    marks.push(
      mark('stem', 'line', {
        x1: zero,
        y1: cy,
        x2: x.map(value),
        y2: cy,
        stroke: color,
        'stroke-width': 2,
      }),
      mark(
        'dot',
        'circle',
        { cx: x.map(value), cy, r: 6, fill: color },
        `${key}: ${fmt.value(value)}`,
      ),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
