import {
  cell,
  categoryColor,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Column: one vertical bar per row, categories on x, values from a zero baseline. */
export const renderColumn: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const keys = rows.map((row) => labelAt(row, categoryKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys },
    { kind: 'linear', values: numbers(rows, valueKey), zero: true },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const zero = frame.yZero();
  const marks: string[] = [];
  rows.forEach((row, i) => {
    const key = labelAt(row, categoryKey);
    const value = numberAt(row, valueKey) ?? 0;
    const top = Math.min(zero, y.map(value));
    const height = Math.abs(y.map(value) - zero);
    const fill = spec.highlight ? categoryColor(spec, palette, key, i) : palette.categorical[0]!;
    marks.push(
      mark(
        'bar',
        'rect',
        { x: x.start(key), y: top, width: x.bandwidth, height, fill },
        `${key}: ${fmt.label(cell(row, valueKey))}`,
      ),
    );
    if (spec.options?.showValues) {
      marks.push(
        label(ctx, fmt.value(value), x.center(key), top - 6, {
          size: 'value',
          tone: 'text',
          anchor: 'middle',
        }),
      );
    }
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
