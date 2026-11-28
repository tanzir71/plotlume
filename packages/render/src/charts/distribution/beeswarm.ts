import {
  beeswarm,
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

/** Beeswarm: every value as a dot on one horizontal axis, pushed apart vertically so none overlap. */
export const renderBeeswarm: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const valueKey = spec.encoding.value!;
  const labelKey = spec.encoding.label;
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: numbers(rows, valueKey) },
    { kind: 'band', keys: [''] },
  );
  const x = frame.xLinear();
  const centerY = frame.plot.y + frame.plot.height / 2;
  const radius = rows.length > 150 ? 3 : 4.5;
  const present = rows
    .map((row, index) => ({ row, index, value: numberAt(row, valueKey) }))
    .filter(
      (item): item is { row: (typeof rows)[number]; index: number; value: number } =>
        item.value !== null,
    );
  const points = beeswarm(
    present.map((item) => x.map(item.value)),
    radius,
    centerY,
  );
  const marks = present.map((item, n) => {
    const name = labelKey === undefined ? '' : labelAt(item.row, labelKey);
    const fill = spec.highlight
      ? categoryColor(spec, palette, name, item.index)
      : palette.categorical[0]!;
    const [cx, cy] = points[n]!;
    return mark(
      'dot',
      'circle',
      { cx, cy, r: radius, fill, stroke: palette.background, 'stroke-width': 1 },
      `${name === '' ? '' : `${name}: `}${fmt.value(item.value)}`,
    );
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
