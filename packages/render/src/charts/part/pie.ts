import {
  arcPath,
  categoryColor,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  sum,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Pie: one slice per row with a positive value, clockwise from 12 o'clock in row order. */
export const renderPie: ChartRenderer = (ctx) => {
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
  const cx = plot.x + plot.width / 2;
  const cy = plot.y + plot.height / 2;
  const total = sum(items.map((item) => item.value));
  let angle = 0;
  const marks = items.map((item) => {
    const sweep = total === 0 ? 0 : (item.value / total) * Math.PI * 2;
    const d = arcPath(cx, cy, 0, radius, angle, angle + sweep);
    angle += sweep;
    return mark(
      'slice',
      'path',
      { d, fill: item.color, stroke: palette.background, 'stroke-width': 1.5 },
      `${item.label}: ${fmt.percent(total === 0 ? 0 : item.value / total)}`,
    );
  });
  return finishChart(ctx, [layout.legend, ...marks]);
};
