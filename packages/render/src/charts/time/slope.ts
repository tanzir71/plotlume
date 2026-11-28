import {
  categoryColor,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  linearScale,
  mark,
  measureText,
  numberAt,
  numbers,
  signColor,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Slope: one line per label from the first series (left) to the second series (right). */
export const renderSlope: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const labelKey = spec.encoding.label!;
  const [start, end] = spec.encoding.series!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const items = rows
    .map((row, i) => ({
      name: labelAt(row, labelKey),
      a: numberAt(row, start!.key),
      b: numberAt(row, end!.key),
      i,
    }))
    .filter(
      (item): item is { name: string; a: number; b: number; i: number } =>
        item.a !== null && item.b !== null,
    );
  const leftText = items.map((item) => `${item.name} ${fmt.value(item.a)}`);
  const rightText = items.map((item) => `${fmt.value(item.b)} ${item.name}`);
  const leftWidth = Math.max(0, ...leftText.map((text) => measureText(text, 12))) + 12;
  const rightWidth = Math.max(0, ...rightText.map((text) => measureText(text, 12))) + 12;
  const x0 = plot.x + leftWidth;
  const x1 = plot.x + plot.width - rightWidth;
  const top = plot.y + 24;
  const bottom = plot.y + plot.height - 8;
  const y = linearScale([...numbers(rows, start!.key), ...numbers(rows, end!.key)], [bottom, top], {
    nice: false,
  });
  const parts: string[] = [
    label(ctx, start!.label, x0, plot.y + 10, { size: 'label', tone: 'text', anchor: 'middle' }),
    label(ctx, end!.label, x1, plot.y + 10, { size: 'label', tone: 'text', anchor: 'middle' }),
  ];
  items.forEach((item, n) => {
    const color = spec.highlight
      ? categoryColor(spec, palette, item.name, item.i)
      : signColor(palette, item.b - item.a);
    const ya = y.map(item.a);
    const yb = y.map(item.b);
    parts.push(
      mark(
        'line',
        'line',
        { x1: x0, y1: ya, x2: x1, y2: yb, stroke: color, 'stroke-width': 2 },
        `${item.name}: ${fmt.value(item.a)} to ${fmt.value(item.b)}`,
      ),
      mark('dot', 'circle', { cx: x0, cy: ya, r: 4, fill: color }),
      mark('dot', 'circle', { cx: x1, cy: yb, r: 4, fill: color }),
      label(ctx, leftText[n] ?? '', x0 - 10, ya, { size: 'label', anchor: 'end', middle: true }),
      label(ctx, rightText[n] ?? '', x1 + 10, yb, { size: 'label', middle: true }),
    );
  });
  return finishChart(ctx, [layout.legend, ...parts]);
};
