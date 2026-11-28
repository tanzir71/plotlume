import {
  cell,
  finishChart,
  labelOf,
  layoutPlot,
  linePath,
  mark,
  numberAt,
  seriesColor,
  seriesLegend,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Bump: rank per series over x; rank 1 at the top. Series values are ranks (1 = first). */
export const renderBump: ChartRenderer = (ctx) => {
  const { spec, rows, palette } = ctx;
  const xKey = spec.encoding.x!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'dot'));
  let maxRank = series.length;
  for (const row of rows)
    for (const item of series) maxRank = Math.max(maxRank, numberAt(row, item.key) ?? 0);
  const ranks = Array.from({ length: maxRank }, (_, i) => String(i + 1));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'point', keys: rows.map((row) => labelOf(cell(row, xKey))) },
    { kind: 'point', keys: ranks },
  );
  const lines: string[] = [];
  const dots: string[] = [];
  series.forEach((item, i) => {
    const points: Point[] = [];
    for (const row of rows) {
      const px = frame.xPos(cell(row, xKey));
      const rank = numberAt(row, item.key);
      const py = rank === null ? null : frame.yPos(String(rank));
      if (px === null || py === null) continue;
      points.push([px, py]);
      dots.push(
        mark(
          'dot',
          'circle',
          {
            cx: px,
            cy: py,
            r: 5,
            fill: colors[i],
            stroke: palette.background,
            'stroke-width': 1.5,
          },
          `${item.label}: #${rank}`,
        ),
      );
    }
    lines.push(
      mark(
        'line',
        'path',
        {
          d: linePath(points),
          fill: 'none',
          stroke: colors[i],
          'stroke-width': 2.5,
          'stroke-linejoin': 'round',
        },
        item.label,
      ),
    );
  });
  return finishChart(ctx, [
    layout.legend,
    frame.grid,
    ...lines,
    ...dots,
    frame.axes,
    frame.overlays,
  ]);
};
