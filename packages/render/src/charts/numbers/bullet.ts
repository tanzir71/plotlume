import {
  bandScale,
  el,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  measureText,
  numberAt,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Bullet: per row, a track, a bar for the value and a target line at the goal, each on its own scale. */
export const renderBullet: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const goalKey = spec.encoding.goal!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const names = rows.map((row) => labelAt(row, categoryKey));
  const labelWidth = Math.max(0, ...names.map((name) => measureText(name, 12))) + 14;
  const valueWidth = 110;
  const trackLeft = plot.x + labelWidth;
  const trackWidth = Math.max(20, plot.width - labelWidth - valueWidth);
  const y = bandScale(names, [plot.y, plot.y + plot.height], 0.35);
  const parts: string[] = [];
  rows.forEach((row, i) => {
    const name = names[i] ?? '';
    const value = Math.max(0, numberAt(row, valueKey) ?? 0);
    const goal = Math.max(0, numberAt(row, goalKey) ?? 0);
    const max = Math.max(value, goal, 1) * 1.1;
    const top = y.start(name);
    const barHeight = y.bandwidth * 0.45;
    const goalX = trackLeft + (goal / max) * trackWidth;
    parts.push(
      label(ctx, name, trackLeft - 12, y.center(name), {
        size: 'label',
        anchor: 'end',
        middle: true,
      }),
      el('rect', {
        x: trackLeft,
        y: top,
        width: trackWidth,
        height: y.bandwidth,
        fill: palette.grid,
      }),
      mark(
        'bar',
        'rect',
        {
          x: trackLeft,
          y: y.center(name) - barHeight / 2,
          width: (value / max) * trackWidth,
          height: barHeight,
          fill: palette.categorical[0],
        },
        `${name}: ${fmt.value(value)}`,
      ),
      mark(
        'target',
        'line',
        {
          x1: goalX,
          y1: top + 2,
          x2: goalX,
          y2: top + y.bandwidth - 2,
          stroke: palette.total,
          'stroke-width': 2.5,
        },
        `${name} goal: ${fmt.value(goal)}`,
      ),
      label(
        ctx,
        `${fmt.value(value)} of ${fmt.value(goal)}`,
        trackLeft + trackWidth + 12,
        y.center(name),
        { size: 'label', tone: 'text', middle: true },
      ),
    );
  });
  return finishChart(ctx, [layout.legend, ...parts]);
};
