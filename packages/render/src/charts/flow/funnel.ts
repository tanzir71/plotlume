import {
  bandScale,
  finishChart,
  label,
  labelAt,
  layoutPlot,
  mark,
  measureText,
  numberAt,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Funnel: one centered bar per stage, width proportional to the value; share of the first stage at the right. */
export const renderFunnel: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const categoryKey = spec.encoding.category!;
  const valueKey = spec.encoding.value!;
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const stages = rows.map((row) => ({
    name: labelAt(row, categoryKey),
    value: Math.max(0, numberAt(row, valueKey) ?? 0),
  }));
  const first = stages[0]?.value ?? 0;
  const max = Math.max(1, ...stages.map((stage) => stage.value));
  const labelWidth = Math.max(0, ...stages.map((stage) => measureText(stage.name, 12))) + 14;
  const valueWidth = spec.options?.showValues ? 120 : 0;
  const barLeft = plot.x + labelWidth;
  const barWidth = Math.max(20, plot.width - labelWidth - valueWidth);
  const center = barLeft + barWidth / 2;
  const y = bandScale(
    stages.map((stage) => stage.name),
    [plot.y, plot.y + plot.height],
    0.18,
  );
  const marks: string[] = [];
  for (const stage of stages) {
    const width = (stage.value / max) * barWidth;
    const share = first === 0 ? 0 : stage.value / first;
    marks.push(
      label(ctx, stage.name, barLeft - 12, y.center(stage.name), {
        size: 'label',
        anchor: 'end',
        middle: true,
      }),
      mark(
        'bar',
        'rect',
        {
          x: center - width / 2,
          y: y.start(stage.name),
          width,
          height: y.bandwidth,
          fill: palette.categorical[0],
        },
        `${stage.name}: ${fmt.value(stage.value)} (${fmt.percent(share)})`,
      ),
    );
    if (spec.options?.showValues) {
      marks.push(
        label(
          ctx,
          `${fmt.value(stage.value)} · ${fmt.percent(share)}`,
          barLeft + barWidth + 12,
          y.center(stage.name),
          { size: 'label', tone: 'text', middle: true },
        ),
      );
    }
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
