import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  seriesColor,
  squarify,
  textOn,
  truncate,
  categoryColor,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Treemap: one squarified cell per row, area proportional to the value; label inside large cells. */
export const renderTreemap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const values = rows.map((row) => Math.max(0, numberAt(row, valueKey) ?? 0));
  const rects = squarify(values, layout.plot);
  const marks: string[] = [];
  rows.forEach((row, i) => {
    const rect = rects[i]!;
    const name = labelAt(row, categoryKey);
    const fill = spec.highlight ? categoryColor(spec, palette, name, i) : seriesColor(palette, i);
    marks.push(
      mark(
        'cell',
        'rect',
        {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          fill,
          stroke: palette.background,
          'stroke-width': 2,
        },
        `${name}: ${fmt.value(values[i] ?? 0)}`,
      ),
    );
    if (rect.width >= 56 && rect.height >= 34) {
      const color = textOn(palette, fill);
      marks.push(
        label(ctx, truncate(name, rect.width - 16, 12), rect.x + 8, rect.y + 18, {
          size: 'label',
          fill: color,
          weight: 600,
        }),
        label(ctx, fmt.value(values[i] ?? 0), rect.x + 8, rect.y + 34, {
          size: 'tick',
          fill: color,
        }),
      );
    }
  });
  return finishChart(ctx, [layout.legend, ...marks]);
};
