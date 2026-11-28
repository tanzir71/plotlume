import {
  distinctLabels,
  extent,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  sequentialColor,
  textOn,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Heatmap: one cell per row at (x category, y category), filled on the sequential ramp. */
export const renderHeatmap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const xKey = spec.encoding.x!;
  const yKey = spec.encoding.y!;
  const valueKey = spec.encoding.value!;
  const domain = extent(numbers(rows, valueKey));
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys: distinctLabels(rows, xKey) },
    { kind: 'band', keys: distinctLabels(rows, yKey) },
  );
  const x = frame.xBand();
  const y = frame.yBand();
  const gapX = Math.abs(x.step) - x.bandwidth;
  const gapY = Math.abs(y.step) - y.bandwidth;
  const width = x.bandwidth + gapX - 2;
  const height = y.bandwidth + gapY - 2;
  const marks: string[] = [];
  for (const row of rows) {
    const value = numberAt(row, valueKey);
    const cx = labelAt(row, xKey);
    const cy = labelAt(row, yKey);
    const fill = value === null ? palette.muted : sequentialColor(palette, value, domain);
    const left = x.center(cx) - width / 2;
    const top = y.center(cy) - height / 2;
    marks.push(
      mark(
        'cell',
        'rect',
        { x: left, y: top, width, height, rx: 2, fill },
        `${cx}, ${cy}: ${value === null ? 'no data' : fmt.value(value)}`,
      ),
    );
    if (value !== null && width >= 32 && height >= 18) {
      marks.push(
        label(ctx, fmt.value(value), left + width / 2, top + height / 2, {
          size: 'tick',
          fill: textOn(palette, fill),
          anchor: 'middle',
          middle: true,
        }),
      );
    }
  }
  return finishChart(ctx, [layout.legend, ...marks, frame.axes]);
};
