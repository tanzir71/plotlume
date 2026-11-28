import {
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  num,
  numberAt,
  sankeyLayout,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Sankey: nodes in columns, ribbons from source to target with thickness proportional to value. */
export const renderSankey: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const sourceKey = spec.encoding.source!;
  const targetKey = spec.encoding.target!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const links = rows.map((row) => ({
    source: labelAt(row, sourceKey),
    target: labelAt(row, targetKey),
    value: numberAt(row, valueKey) ?? 0,
  }));
  const result = sankeyLayout(links, {
    x: plot.x,
    y: plot.y + 4,
    width: plot.width,
    height: plot.height - 8,
  });
  const lastColumn = Math.max(0, ...result.nodes.map((node) => node.column));
  const ribbons = result.links.map((link) => {
    const mx = (link.sx + link.tx) / 2;
    const d =
      `M${num(link.sx)} ${num(link.sy0)}C${num(mx)} ${num(link.sy0)} ${num(mx)} ${num(link.ty0)} ${num(link.tx)} ${num(link.ty0)}` +
      `L${num(link.tx)} ${num(link.ty1)}C${num(mx)} ${num(link.ty1)} ${num(mx)} ${num(link.sy1)} ${num(link.sx)} ${num(link.sy1)}Z`;
    return mark(
      'link',
      'path',
      { d, fill: palette.sequential[1] },
      `${link.source} → ${link.target}: ${fmt.value(link.value)}`,
    );
  });
  const nodes: string[] = [];
  for (const node of result.nodes) {
    nodes.push(
      mark(
        'node',
        'rect',
        {
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          fill: palette.categorical[0],
        },
        `${node.name}: ${fmt.value(node.value)}`,
      ),
    );
    const last = node.column === lastColumn;
    nodes.push(
      label(
        ctx,
        `${node.name} ${fmt.value(node.value)}`,
        last ? node.x - 6 : node.x + node.width + 6,
        node.y + node.height / 2,
        {
          size: 'label',
          tone: 'text',
          anchor: last ? 'end' : 'start',
          middle: true,
        },
      ),
    );
  }
  return finishChart(ctx, [layout.legend, ...ribbons, ...nodes]);
};
