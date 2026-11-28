import {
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

/** Bar: horizontal bars, categories top to bottom (sorted by `options.sort`), values from zero. */
export const renderBar: ChartRenderer = (ctx) => {
  const { spec, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const sort = spec.options?.sort ?? 'none';
  const rows = ctx.rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      if (sort === 'none') return a.index - b.index;
      const diff = (numberAt(a.row, valueKey) ?? 0) - (numberAt(b.row, valueKey) ?? 0);
      return (sort === 'asc' ? diff : -diff) || a.index - b.index;
    });
  const layout = layoutPlot(ctx, []);
  const keys = rows.map(({ row }) => labelAt(row, categoryKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: numbers(ctx.rows, valueKey), zero: true },
    { kind: 'band', keys },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const zero = frame.xZero();
  const marks: string[] = [];
  for (const { row, index } of rows) {
    const key = labelAt(row, categoryKey);
    const value = numberAt(row, valueKey) ?? 0;
    const end = x.map(value);
    const fill = spec.highlight
      ? categoryColor(spec, palette, key, index)
      : palette.categorical[0]!;
    marks.push(
      mark(
        'bar',
        'rect',
        {
          x: Math.min(zero, end),
          y: y.start(key),
          width: Math.abs(end - zero),
          height: y.bandwidth,
          fill,
        },
        `${key}: ${fmt.value(value)}`,
      ),
    );
    if (spec.options?.showValues) {
      marks.push(
        label(ctx, fmt.value(value), end + (value < 0 ? -6 : 6), y.center(key), {
          size: 'value',
          tone: 'text',
          anchor: value < 0 ? 'end' : 'start',
          middle: true,
        }),
      );
    }
  }
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
