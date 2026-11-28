import {
  finishChart,
  label,
  layoutPlot,
  markText,
  numberAt,
  type ChartRenderer,
} from '../../kernel/index.js';

/** KPI: the last non-null value, large, with the change against the previous value. */
export const renderKpi: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const valueKey = spec.encoding.value!;
  const values = rows
    .map((row) => numberAt(row, valueKey))
    .filter((value): value is number => value !== null);
  const current = values[values.length - 1] ?? 0;
  const previous = values.length > 1 ? values[values.length - 2]! : null;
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
  return finishChart(ctx, [layout.legend, ...parts]);
};
