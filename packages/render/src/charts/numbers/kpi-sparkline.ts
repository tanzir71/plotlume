import {
  cell,
  el,
  finishChart,
  label,
  layoutPlot,
  linePath,
  linearScale,
  mark,
  markText,
  numberAt,
  pointScale,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** KPI + sparkline: the last value large, the change against the previous value, and the trend line below. */
export const renderKpiSparkline: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const valueKey = spec.encoding.value!;
  const series = rows
    .map((row, index) => ({ key: `${index}`, x: cell(row, xKey), value: numberAt(row, valueKey) }))
    .filter(
      (item): item is { key: string; x: (typeof item)['x']; value: number } => item.value !== null,
    );
  const current = series[series.length - 1]?.value ?? 0;
  const previous = series.length > 1 ? series[series.length - 2]!.value : null;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const parts = [
    markText('value', fmt.value(current), {
      x: plot.x,
      y: plot.y + 36,
      'font-size': 32,
      'font-weight': 600,
      fill: palette.text,
    }),
  ];
  if (previous !== null && previous !== 0) {
    const change = (current - previous) / Math.abs(previous);
    parts.push(
      label(
        ctx,
        `${change >= 0 ? '+' : ''}${fmt.percent(change)} vs previous`,
        plot.x,
        plot.y + 60,
        { size: 'label', fill: change >= 0 ? palette.positive : palette.negative },
      ),
    );
  }
  const top = plot.y + 80;
  const bottom = plot.y + plot.height - 4;
  const xs = pointScale(
    series.map((item) => item.key),
    [plot.x + 4, plot.x + plot.width - 4],
  );
  const ys = linearScale(
    series.map((item) => item.value),
    [bottom, Math.min(top, bottom - 10)],
    { nice: false },
  );
  const points: Point[] = series.map((item) => [xs.map(item.key), ys.map(item.value)]);
  parts.push(
    mark(
      'line',
      'path',
      {
        d: linePath(points),
        fill: 'none',
        stroke: palette.categorical[0],
        'stroke-width': 2,
        'stroke-linejoin': 'round',
      },
      spec.title,
    ),
  );
  const last = points[points.length - 1];
  if (last !== undefined)
    parts.push(el('circle', { cx: last[0], cy: last[1], r: 3.5, fill: palette.categorical[0] }));
  return finishChart(ctx, [layout.legend, ...parts]);
};
