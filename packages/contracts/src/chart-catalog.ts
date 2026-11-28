/**
 * Chart type catalog for spec v2. Planner-owned contract: every renderer, validator, recommender
 * and UI reads chart metadata from here. 46 types in 8 families.
 */

export const CHART_FAMILIES = [
  'time',
  'compare',
  'part',
  'distribution',
  'relationship',
  'flow',
  'maps',
  'numbers',
] as const;
export type ChartFamily = (typeof CHART_FAMILIES)[number];

export const CHART_FAMILY_LABELS: Readonly<Record<ChartFamily, string>> = {
  time: 'Change over time',
  compare: 'Compare',
  part: 'Part to whole',
  distribution: 'Distribution',
  relationship: 'Relationship',
  flow: 'Flow and process',
  maps: 'Maps',
  numbers: 'Numbers and tables',
};

/** Encoding channels. Each names one column of `spec.data`, except `series` (a list of columns). */
export const ENCODING_CHANNELS = [
  'x',
  'y',
  'series',
  'category',
  'value',
  'label',
  'color',
  'size',
  'group',
  'start',
  'end',
  'source',
  'target',
  'goal',
  'region',
  'date',
] as const;
export type EncodingChannel = (typeof ENCODING_CHANNELS)[number];

/** Values of the `data-pl-mark` attribute a renderer may emit. */
export const MARK_KINDS = [
  'line',
  'area',
  'bar',
  'dot',
  'stem',
  'slice',
  'arc',
  'cell',
  'box',
  'trend',
  'node',
  'link',
  'region',
  'symbol',
  'tile',
  'value',
  'target',
  'row',
] as const;
export type MarkKind = (typeof MARK_KINDS)[number];

export interface ChartTypeInfo {
  /** Display name, e.g. "Stacked area". */
  readonly label: string;
  readonly family: ChartFamily;
  /** Channels that must be set in `spec.encoding`. */
  readonly required: readonly EncodingChannel[];
  /** Channels whose column must hold numbers (null cells allowed). `series` means every series key. */
  readonly numeric: readonly EncodingChannel[];
  /** Minimum and maximum `encoding.series` length when `series` is required. */
  readonly series?: { readonly min: number; readonly max: number };
  /** Mark kinds the renderer emits, in drawing order. */
  readonly marks: readonly MarkKind[];
  /** One-line use case shown in pickers and type pages. */
  readonly useWhen: string;
}

const t = (
  label: string,
  family: ChartFamily,
  required: readonly EncodingChannel[],
  numeric: readonly EncodingChannel[],
  marks: readonly MarkKind[],
  useWhen: string,
  series?: { min: number; max: number },
): ChartTypeInfo =>
  series
    ? { label, family, required, numeric, marks, useWhen, series }
    : { label, family, required, numeric, marks, useWhen };

export const CHART_CATALOG = {
  line: t('Line', 'time', ['x', 'series'], ['series'], ['line'], 'One measure changing over time', {
    min: 1,
    max: 1,
  }),
  'multi-line': t(
    'Multi-line',
    'time',
    ['x', 'series'],
    ['series'],
    ['line'],
    'Several measures over time',
    { min: 2, max: 6 },
  ),
  area: t(
    'Area',
    'time',
    ['x', 'series'],
    ['series'],
    ['area', 'line'],
    'Volume of one measure over time',
    { min: 1, max: 1 },
  ),
  'stacked-area': t(
    'Stacked area',
    'time',
    ['x', 'series'],
    ['series'],
    ['area'],
    'Parts of a total over time',
    { min: 2, max: 6 },
  ),
  'step-line': t(
    'Step line',
    'time',
    ['x', 'series'],
    ['series'],
    ['line'],
    'Values that change in steps',
    { min: 1, max: 4 },
  ),
  slope: t(
    'Slope',
    'time',
    ['label', 'series'],
    ['series'],
    ['line', 'dot'],
    'Change between two moments per item',
    { min: 2, max: 2 },
  ),
  bump: t('Bump', 'time', ['x', 'series'], ['series'], ['line', 'dot'], 'Rank changes over time', {
    min: 2,
    max: 6,
  }),
  'small-multiples': t(
    'Small multiples',
    'time',
    ['x', 'y', 'group'],
    ['y'],
    ['line'],
    'The same trend for many groups',
  ),
  'column-line': t(
    'Column + line',
    'time',
    ['x', 'series'],
    ['series'],
    ['bar', 'line'],
    'A total and a rate together',
    { min: 2, max: 2 },
  ),
  column: t(
    'Column',
    'compare',
    ['category', 'value'],
    ['value'],
    ['bar'],
    'Compare a few categories',
  ),
  bar: t('Bar', 'compare', ['category', 'value'], ['value'], ['bar'], 'Rank many categories'),
  'grouped-column': t(
    'Grouped column',
    'compare',
    ['category', 'series'],
    ['series'],
    ['bar'],
    'Compare measures side by side',
    { min: 2, max: 6 },
  ),
  'stacked-column': t(
    'Stacked column',
    'compare',
    ['category', 'series'],
    ['series'],
    ['bar'],
    'Totals and their parts',
    { min: 2, max: 6 },
  ),
  'stacked-bar-100': t(
    '100% stacked bar',
    'compare',
    ['category', 'series'],
    ['series'],
    ['bar'],
    'Shares within each category',
    { min: 2, max: 6 },
  ),
  'diverging-bar': t(
    'Diverging bar',
    'compare',
    ['category', 'value'],
    ['value'],
    ['bar'],
    'Gains and losses around zero',
  ),
  'dot-plot': t(
    'Dot plot',
    'compare',
    ['label', 'series'],
    ['series'],
    ['dot'],
    'Values on one shared scale',
    { min: 1, max: 3 },
  ),
  lollipop: t(
    'Lollipop',
    'compare',
    ['label', 'value'],
    ['value'],
    ['stem', 'dot'],
    'A lighter ranked bar chart',
  ),
  dumbbell: t(
    'Dumbbell',
    'compare',
    ['label', 'series'],
    ['series'],
    ['stem', 'dot'],
    'The gap between two values',
    { min: 2, max: 2 },
  ),
  pie: t(
    'Pie',
    'part',
    ['category', 'value'],
    ['value'],
    ['slice'],
    'Shares of a whole, up to six parts',
  ),
  donut: t(
    'Donut',
    'part',
    ['category', 'value'],
    ['value'],
    ['slice'],
    'Shares with room for a total',
  ),
  treemap: t(
    'Treemap',
    'part',
    ['category', 'value'],
    ['value'],
    ['cell'],
    'Many parts of a whole',
  ),
  waffle: t(
    'Waffle',
    'part',
    ['category', 'value'],
    ['value'],
    ['cell'],
    'Shares counted in 100 squares',
  ),
  sunburst: t(
    'Sunburst',
    'part',
    ['group', 'category', 'value'],
    ['value'],
    ['arc'],
    'Two levels of parts',
  ),
  histogram: t('Histogram', 'distribution', ['value'], ['value'], ['bar'], 'How values spread'),
  'box-plot': t(
    'Box plot',
    'distribution',
    ['category', 'value'],
    ['value'],
    ['box'],
    'Spread per group',
  ),
  beeswarm: t('Beeswarm', 'distribution', ['value'], ['value'], ['dot'], 'Every value as a dot'),
  ridgeline: t(
    'Ridgeline',
    'distribution',
    ['category', 'value'],
    ['value'],
    ['area'],
    'Compare many distributions',
  ),
  violin: t(
    'Violin',
    'distribution',
    ['category', 'value'],
    ['value'],
    ['area'],
    'Distribution shape per group',
  ),
  scatter: t('Scatter', 'relationship', ['x', 'y'], ['x', 'y'], ['dot'], 'How two measures relate'),
  bubble: t(
    'Bubble',
    'relationship',
    ['x', 'y', 'size'],
    ['x', 'y', 'size'],
    ['dot'],
    'Two measures plus size',
  ),
  'connected-scatter': t(
    'Connected scatter',
    'relationship',
    ['x', 'y', 'label'],
    ['x', 'y'],
    ['line', 'dot'],
    'Two measures moving together over time',
  ),
  heatmap: t(
    'Heatmap',
    'relationship',
    ['x', 'y', 'value'],
    ['value'],
    ['cell'],
    'A value across two categories',
  ),
  'scatter-trend': t(
    'Scatter + trend',
    'relationship',
    ['x', 'y'],
    ['x', 'y'],
    ['dot', 'trend'],
    'A relationship and its trend line',
  ),
  sankey: t(
    'Sankey',
    'flow',
    ['source', 'target', 'value'],
    ['value'],
    ['link', 'node'],
    'Flows between stages',
  ),
  waterfall: t(
    'Waterfall',
    'flow',
    ['category', 'value'],
    ['value'],
    ['bar'],
    'How a total is built step by step',
  ),
  funnel: t('Funnel', 'flow', ['category', 'value'], ['value'], ['bar'], 'Drop-off between stages'),
  gantt: t('Gantt', 'flow', ['label', 'start', 'end'], [], ['bar'], 'Tasks on a timeline'),
  choropleth: t(
    'Choropleth',
    'maps',
    ['region', 'value'],
    ['value'],
    ['region'],
    'A rate per region on a real map',
  ),
  'symbol-map': t(
    'Symbol map',
    'maps',
    ['region', 'size'],
    ['size'],
    ['symbol'],
    'Totals per region as circles',
  ),
  'tile-grid-map': t(
    'Tile grid map',
    'maps',
    ['region', 'value'],
    ['value'],
    ['tile'],
    'US states at equal size',
  ),
  'hex-map': t(
    'Hex map',
    'maps',
    ['region', 'value'],
    ['value'],
    ['tile'],
    'US states as hexagons',
  ),
  kpi: t('KPI', 'numbers', ['value'], ['value'], ['value'], 'One headline number'),
  'kpi-sparkline': t(
    'KPI + sparkline',
    'numbers',
    ['x', 'value'],
    ['value'],
    ['value', 'line'],
    'A headline number and its trend',
  ),
  bullet: t(
    'Bullet',
    'numbers',
    ['category', 'value', 'goal'],
    ['value', 'goal'],
    ['bar', 'target'],
    'Progress against a goal',
  ),
  table: t('Table', 'numbers', [], [], ['row'], 'Exact values, with optional bars'),
  'calendar-heatmap': t(
    'Calendar heatmap',
    'numbers',
    ['date', 'value'],
    ['value'],
    ['cell'],
    'Daily activity over months',
  ),
} as const satisfies Record<string, ChartTypeInfo>;

export type ChartTypeV2 = keyof typeof CHART_CATALOG;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];
