import {
  categoryColor,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  sum,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Waffle: a 10 x 10 grid; each category gets cells by largest-remainder rounding of its share. */
export const renderWaffle: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const items = rows.map((row, i) => ({
    label: labelAt(row, categoryKey),
    value: Math.max(0, numberAt(row, valueKey) ?? 0),
    color: categoryColor(spec, palette, labelAt(row, categoryKey), i),
  }));
  const total = sum(items.map((item) => item.value));
  const exact = items.map((item) => (total === 0 ? 0 : (item.value / total) * 100));
  const counts = exact.map((share) => Math.floor(share));
  const order = exact
    .map((share, i) => ({ rest: share - Math.floor(share), i }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  let missing = total === 0 ? 0 : 100 - counts.reduce((a, b) => a + b, 0);
  for (const { i } of order) {
    if (missing <= 0) break;
    counts[i] = (counts[i] ?? 0) + 1;
    missing--;
  }
  const legend = items.map((item, i) => ({
    label: `${item.label} ${fmt.percent((counts[i] ?? 0) / 100)}`,
    color: item.color,
    shape: 'square' as const,
  }));
  const layout = layoutPlot(ctx, legend);
  const plot = layout.plot;
  const size = Math.min(plot.width, plot.height) / 10;
  const x0 = plot.x + (plot.width - size * 10) / 2;
  const y0 = plot.y + (plot.height - size * 10) / 2;
  const owner: number[] = [];
  counts.forEach((count, i) => {
    for (let n = 0; n < count; n++) owner.push(i);
  });
  const marks: string[] = [];
  for (let cell = 0; cell < 100; cell++) {
    const index = owner[cell];
    const item = index === undefined ? undefined : items[index];
    marks.push(
      mark(
        'cell',
        'rect',
        {
          x: x0 + (cell % 10) * size + 1,
          y: y0 + Math.floor(cell / 10) * size + 1,
          width: size - 2,
          height: size - 2,
          rx: 1.5,
          fill: item?.color ?? palette.muted,
        },
        item?.label,
      ),
    );
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
