import type { ChartSpecV1 } from '@plotlume/contracts/chart-spec';

const common = {
  version: '1' as const,
  title: 'Revenue',
  description: 'Revenue over time',
  data: [{ month: 'Jan', revenue: 10, target: 8 }],
};

const line = {
  ...common,
  type: 'line' as const,
  xKey: 'month',
  series: [{ key: 'revenue', label: 'Revenue' }],
} satisfies ChartSpecV1;

const pie = {
  ...common,
  type: 'pie' as const,
  categoryKey: 'month',
  valueKey: 'revenue',
} satisfies ChartSpecV1;

const scatter = {
  ...common,
  type: 'scatter' as const,
  xKey: 'revenue',
  series: [{ key: 'target', label: 'Target' }],
} satisfies ChartSpecV1;

void line;
void pie;
void scatter;

// @ts-expect-error line charts require xKey
const lineWithoutX: ChartSpecV1 = {
  ...common,
  type: 'line',
  series: [{ key: 'revenue', label: 'Revenue' }],
};

// @ts-expect-error pie charts require categoryKey and valueKey
const pieWithoutValue: ChartSpecV1 = {
  ...common,
  type: 'pie',
  categoryKey: 'month',
};

// @ts-expect-error scatter charts require at least one y-series
const scatterWithoutSeries: ChartSpecV1 = {
  ...common,
  type: 'scatter',
  xKey: 'revenue',
};

const stackedWithoutStackId: ChartSpecV1 = {
  ...common,
  type: 'stacked-bar',
  xKey: 'month',
  // @ts-expect-error every stacked series requires stackId
  series: [{ key: 'revenue', label: 'Revenue' }],
};

void lineWithoutX;
void pieWithoutValue;
void scatterWithoutSeries;
void stackedWithoutStackId;
