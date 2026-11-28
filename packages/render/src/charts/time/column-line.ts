import {
  cell,
  finishChart,
  label,
  labelOf,
  layoutPlot,
  linearScale,
  linePath,
  mark,
  measureText,
  numberAt,
  numbers,
  seriesLegend,
  xyFrame,
  type ChartRenderer,
  type Point,
} from '../../kernel/index.js';

/** Column + line: series 1 as columns on the left axis, series 2 as a line on its own right axis. */
export const renderColumnLine: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const [barSeries, lineSeries] = spec.encoding.series!;
  const colors = [palette.categorical[0]!, palette.categorical[1]!];
  const legend = seriesLegend([barSeries!], [colors[0]!], 'square').concat(
    seriesLegend([lineSeries!], [colors[1]!], 'line'),
  );
  const layout = layoutPlot(ctx, legend);
  const lineValues = numbers(rows, lineSeries!.key);
  const probe = linearScale(lineValues, [0, 1], { zero: true });
  const rightWidth = Math.max(...probe.ticks.map((tick) => measureText(fmt.tick(tick), 11))) + 10;
  const area = { ...layout.plot, width: layout.plot.width - rightWidth };
  const keys = rows.map((row) => labelOf(cell(row, xKey)));
  const frame = xyFrame(
    ctx,
    area,
    { kind: 'band', keys },
    { kind: 'linear', values: numbers(rows, barSeries!.key), zero: true },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const zero = frame.yZero();
  const right = linearScale(lineValues, [frame.plot.y + frame.plot.height, frame.plot.y], {
    zero: true,
  });
  const marks: string[] = [];
  const points: Point[] = [];
  rows.forEach((row, i) => {
    const key = keys[i] ?? '';
    const value = numberAt(row, barSeries!.key);
    if (value !== null) {
      const top = Math.min(zero, y.map(value));
      marks.push(
        mark(
          'bar',
          'rect',
          {
            x: x.start(key),
            y: top,
            width: x.bandwidth,
            height: Math.abs(y.map(value) - zero),
            fill: colors[0],
          },
          `${key}: ${fmt.value(value)}`,
        ),
      );
    }
    const rate = numberAt(row, lineSeries!.key);
    if (rate !== null) points.push([x.center(key), right.map(rate)]);
  });
  marks.push(
    mark(
      'line',
      'path',
      {
        d: linePath(points),
        fill: 'none',
        stroke: colors[1],
        'stroke-width': 2.5,
        'stroke-linejoin': 'round',
      },
      lineSeries!.label,
    ),
  );
  const rightAxis = right.ticks.map((tick) =>
    label(ctx, fmt.tick(tick), frame.plot.x + frame.plot.width + 8, right.map(tick), {
      size: 'tick',
      tone: 'muted',
      middle: true,
    }),
  );
  return finishChart(ctx, [
    layout.legend,
    frame.grid,
    ...marks,
    frame.axes,
    ...rightAxis,
    frame.overlays,
  ]);
};
