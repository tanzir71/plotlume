import {
  finishChart,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  seriesColor,
  seriesLegend,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Dumbbell: per label, a stem between the two series values with a dot at each end. */
export const renderDumbbell: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const labelKey = spec.encoding.label!;
  const series = spec.encoding.series!;
  const colors = series.map((_, i) => seriesColor(palette, i));
  const layout = layoutPlot(ctx, seriesLegend(series, colors, 'dot'));
  const keys = rows.map((row) => labelAt(row, labelKey));
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'linear', values: series.flatMap((item) => numbers(rows, item.key)) },
    { kind: 'band', keys },
  );
  const x = frame.xLinear();
  const y = frame.yBand();
  const stems: string[] = [];
  const dots: string[] = [];
  rows.forEach((row, r) => {
    const key = keys[r] ?? '';
    const cy = y.center(key);
    const a = numberAt(row, series[0]!.key);
    const b = numberAt(row, series[1]!.key);
    if (a === null || b === null) return;
    stems.push(
      mark(
        'stem',
        'line',
        { x1: x.map(a), y1: cy, x2: x.map(b), y2: cy, stroke: palette.muted, 'stroke-width': 3 },
        `${key}: ${fmt.value(a)} to ${fmt.value(b)}`,
      ),
    );
    dots.push(
      mark(
        'dot',
        'circle',
        { cx: x.map(a), cy, r: 6, fill: colors[0] },
        `${key}, ${series[0]!.label}: ${fmt.value(a)}`,
      ),
      mark(
        'dot',
        'circle',
        { cx: x.map(b), cy, r: 6, fill: colors[1] },
        `${key}, ${series[1]!.label}: ${fmt.value(b)}`,
      ),
    );
  });
  return finishChart(ctx, [
    layout.legend,
    frame.grid,
    ...stems,
    ...dots,
    frame.axes,
    frame.overlays,
  ]);
};
