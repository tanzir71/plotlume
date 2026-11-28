import {
  arcPath,
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  seriesColor,
  seriesLegend,
  sum,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Sunburst: inner ring = groups (first-seen order), outer ring = rows within each group. */
export const renderSunburst: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const groupKey = spec.encoding.group!;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const groups: { name: string; rows: { name: string; value: number }[] }[] = [];
  for (const row of rows) {
    const name = labelAt(row, groupKey);
    let group = groups.find((g) => g.name === name);
    if (!group) {
      group = { name, rows: [] };
      groups.push(group);
    }
    group.rows.push({
      name: labelAt(row, categoryKey),
      value: Math.max(0, numberAt(row, valueKey) ?? 0),
    });
  }
  const colors = groups.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(
    ctx,
    seriesLegend(
      groups.map((g) => ({ label: g.name })),
      colors,
      'dot',
    ),
  );
  const plot = layout.plot;
  const radius = Math.min(plot.width, plot.height) / 2 - 4;
  const cx = plot.x + plot.width / 2;
  const cy = plot.y + plot.height / 2;
  const total = sum(groups.flatMap((g) => g.rows.map((r) => r.value)));
  const inner: string[] = [];
  const outer: string[] = [];
  let angle = 0;
  groups.forEach((group, g) => {
    const groupTotal = sum(group.rows.map((r) => r.value));
    const start = angle;
    for (const leaf of group.rows) {
      const sweep = total === 0 ? 0 : (leaf.value / total) * Math.PI * 2;
      outer.push(
        mark(
          'arc',
          'path',
          {
            d: arcPath(cx, cy, radius * 0.62, radius, angle, angle + sweep),
            fill: colors[g],
            stroke: palette.background,
            'stroke-width': 1.5,
          },
          `${group.name} / ${leaf.name}: ${fmt.value(leaf.value)}`,
        ),
      );
      angle += sweep;
    }
    inner.push(
      mark(
        'arc',
        'path',
        {
          d: arcPath(cx, cy, radius * 0.28, radius * 0.6, start, angle),
          fill: colors[g],
          stroke: palette.background,
          'stroke-width': 1.5,
        },
        `${group.name}: ${fmt.value(groupTotal)}`,
      ),
    );
  });
  return finishChart(ctx, [layout.legend, ...inner, ...outer]);
};
