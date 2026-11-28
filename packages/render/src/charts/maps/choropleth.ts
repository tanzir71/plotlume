import {
  cell,
  el,
  extent,
  finishChart,
  fitGeography,
  getGeography,
  layoutPlot,
  mark,
  matchRegion,
  numberAt,
  numbers,
  sequentialColor,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Choropleth: every shape of the geography, filled by its value on the sequential ramp. */
export const renderChoropleth: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const regionKey = spec.encoding.region!;
  const valueKey = spec.encoding.value!;
  const geography = getGeography(spec.options?.geography ?? 'us-states');
  const layout = layoutPlot(ctx, []);
  const fit = fitGeography(geography, layout.plot);
  const domain = extent(numbers(rows, valueKey));
  const values = new Map<string, number>();
  for (const row of rows) {
    const shape = matchRegion(geography, cell(row, regionKey));
    const value = numberAt(row, valueKey);
    if (shape && value !== null) values.set(shape.id, value);
  }
  const marks = geography.shapes.map((shape) => {
    const value = values.get(shape.id);
    const fill = value === undefined ? palette.muted : sequentialColor(palette, value, domain);
    const tooltip =
      value === undefined ? `${shape.name}: no data` : `${shape.name}: ${fmt.value(value)}`;
    return mark(
      'region',
      'path',
      {
        d: shape.d,
        fill,
        stroke: palette.background,
        'stroke-width': 0.75,
        'vector-effect': 'non-scaling-stroke',
      },
      tooltip,
    );
  });
  return finishChart(ctx, [layout.legend, el('g', { transform: fit.transform }, marks)]);
};
