import {
  categoryColor,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  sqrtScale,
  textOn,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Bubble: scatter with circle area proportional to the size column; largest drawn first. */
export const renderBubble: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const sizeKey = spec.encoding.size!;
  const labelKey = spec.encoding.label;
  const layout = layoutPlot(ctx, []);
  const maxRadius = Math.min(28, Math.min(layout.plot.width, layout.plot.height) / 10);
  const area = {
    x: layout.plot.x,
    y: layout.plot.y + maxRadius,
    width: layout.plot.width - maxRadius,
    height: layout.plot.height - maxRadius,
  };
  const frame = xyFrame(
    ctx,
    area,
    { kind: 'linear', values: numbers(rows, xKey) },
    { kind: 'linear', values: numbers(rows, yKey) },
  );
  const x = frame.xLinear();
  const y = frame.yLinear();
  const radius = sqrtScale(numbers(rows, sizeKey), [2, maxRadius]);
  const items = rows
    .map((row, index) => ({
      row,
      index,
      vx: numberAt(row, xKey),
      vy: numberAt(row, yKey),
      size: numberAt(row, sizeKey) ?? 0,
    }))
    .filter(
      (item): item is typeof item & { vx: number; vy: number } =>
        item.vx !== null && item.vy !== null,
    )
    .sort((a, b) => b.size - a.size || a.index - b.index);
  const marks: string[] = [];
  for (const item of items) {
    const name = labelKey === undefined ? '' : labelAt(item.row, labelKey);
    const fill = spec.highlight
      ? categoryColor(spec, palette, name, item.index)
      : palette.categorical[0]!;
    const r = radius(item.size);
    const cx = x.map(item.vx);
    const cy = y.map(item.vy);
    marks.push(
      mark(
        'dot',
        'circle',
        { cx, cy, r, fill, stroke: palette.background, 'stroke-width': 1.5 },
        `${name === '' ? '' : `${name}: `}${fmt.value(item.vx)}, ${fmt.value(item.vy)}, size ${fmt.value(item.size)}`,
      ),
    );
    if (name !== '' && r >= 14)
      marks.push(
        label(ctx, name, cx, cy, {
          size: 'tick',
          fill: textOn(palette, fill),
          anchor: 'middle',
          middle: true,
        }),
      );
  }
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
