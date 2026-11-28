import {
  el,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  numberAt,
  signColor,
  xyFrame,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Waterfall: each row is a change; bars float from the running total before to the total after. */
export const renderWaterfall: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const steps: { key: string; value: number; start: number; end: number }[] = [];
  let total = 0;
  for (const row of rows) {
    const value = numberAt(row, valueKey) ?? 0;
    steps.push({ key: labelAt(row, categoryKey), value, start: total, end: total + value });
    total += value;
  }
  const layout = layoutPlot(ctx, []);
  const frame = xyFrame(
    ctx,
    layout.plot,
    { kind: 'band', keys: steps.map((step) => step.key) },
    { kind: 'linear', values: steps.flatMap((step) => [step.start, step.end]), zero: true },
  );
  const x = frame.xBand();
  const y = frame.yLinear();
  const marks: string[] = [];
  steps.forEach((step, i) => {
    const top = y.map(Math.max(step.start, step.end));
    const bottom = y.map(Math.min(step.start, step.end));
    const left = x.start(step.key);
    marks.push(
      mark(
        'bar',
        'rect',
        {
          x: left,
          y: top,
          width: x.bandwidth,
          height: Math.max(1, bottom - top),
          fill: signColor(palette, step.value),
        },
        `${step.key}: ${fmt.value(step.value)}`,
      ),
    );
    const next = steps[i + 1];
    if (next !== undefined) {
      const level = y.map(step.end);
      marks.push(
        el('line', {
          x1: left + x.bandwidth,
          y1: level,
          x2: x.start(next.key),
          y2: level,
          stroke: palette.axis,
          'stroke-width': 1,
        }),
      );
    }
    if (spec.options?.showValues) {
      const text = `${step.value > 0 ? '+' : ''}${fmt.value(step.value)}`;
      marks.push(
        label(ctx, text, x.center(step.key), top - 6, {
          size: 'value',
          tone: 'text',
          anchor: 'middle',
        }),
      );
    }
  });
  return finishChart(ctx, [layout.legend, frame.grid, ...marks, frame.axes, frame.overlays]);
};
