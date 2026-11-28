import {
  arcPath,
  categoryColor,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  sum,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Donut: pie slices on a ring (inner radius `options.innerRadius`, default 0.6) with the total in the middle. */
export const renderDonut: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const items = rows.map((row, i) => ({
    label: labelAt(row, categoryKey),
    value: Math.max(0, numberAt(row, valueKey) ?? 0),
    color: categoryColor(spec, palette, labelAt(row, categoryKey), i),
  }));
  const layout = layoutPlot(
    ctx,
    items.map((item) => ({ label: item.label, color: item.color, shape: 'dot' as const })),
  );
  const plot = layout.plot;
  const radius = Math.min(plot.width, plot.height) / 2 - 4;
  const inner = radius * (spec.options?.innerRadius ?? 0.6);
  const cx = plot.x + plot.width / 2;
  const cy = plot.y + plot.height / 2;
  const total = sum(items.map((item) => item.value));
  let angle = 0;
  const marks = items.map((item) => {
    const sweep = total === 0 ? 0 : (item.value / total) * Math.PI * 2;
    const d = arcPath(cx, cy, inner, radius, angle, angle + sweep);
    angle += sweep;
    return mark(
      'slice',
      'path',
      { d, fill: item.color, stroke: palette.background, 'stroke-width': 1.5 },
      `${item.label}: ${fmt.percent(total === 0 ? 0 : item.value / total)}`,
    );
  });
  const center = [
    label(ctx, fmt.value(total), cx, cy - 2, {
      size: 'value',
      tone: 'text',
      anchor: 'middle',
      weight: 600,
    }),
    label(ctx, 'Total', cx, cy + 14, { size: 'tick', tone: 'muted', anchor: 'middle' }),
  ];
  return finishChart(ctx, [layout.legend, ...marks, ...center]);
};
