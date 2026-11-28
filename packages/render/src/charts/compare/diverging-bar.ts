import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  signColor,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Diverging bar: horizontal bars left (negative) or right (positive) of zero, in data order. */
export const renderDivergingBar: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const keys = rows.map((row) => labelAt(row, categoryKey));
  const values = numbers(rows, valueKey);
  const reach = Math.max(1, ...values.map((value) => Math.abs(value)));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: [-reach * 1.15, reach * 1.15], zero: true },
    { kind: 'band', keys },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const zero = frame.xZero();
  const marks: string[] = [];
  rows.forEach((row, r) => {
    const key = keys[r] ?? '';
    const value = numberAt(row, valueKey) ?? 0;
    const end = x.map(value);
    marks.push(
      mark(
        'bar',
        'rect',
        {
          x: Math.min(zero, end),
          y: y.start(key),
          width: Math.abs(end - zero),
          height: y.bandwidth,
          fill: signColor(palette, value),
        },
        `${key}: ${fmt.value(value)}`,
      ),
      label(
        ctx,
        `${value > 0 ? '+' : ''}${fmt.value(value)}`,
        end + (value < 0 ? -6 : 6),
        y.center(key),
        { size: 'tick', tone: 'secondary', anchor: value < 0 ? 'end' : 'start', middle: true },
      ),
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
