import { z } from 'zod';

import { axisOptionsSchema, formatOptionsSchema, legendOptionsSchema } from './chart-options.js';
import { distinctColumnCount, MAX_DATASET_COLUMNS } from './data-constraints.js';
import { scalarRowsSchema, type ScalarRow } from './scalar.js';
import { cssColorSchema, themeTokensSchema } from './theme.js';

export const chartTypeSchema = z.enum([
  'kpi',
  'table',
  'line',
  'area',
  'bar',
  'stacked-bar',
  'pie',
  'donut',
  'scatter',
]);

const seriesShape = {
  key: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  color: cssColorSchema.optional(),
};

export const chartSeriesSchema = z.strictObject({
  ...seriesShape,
  stackId: z.string().trim().min(1).max(64).optional(),
});

export const stackedChartSeriesSchema = z.strictObject({
  ...seriesShape,
  stackId: z.string().trim().min(1).max(64),
});

const chartDataSchema = scalarRowsSchema
  .min(1)
  .max(1_000)
  .superRefine((rows, context) => {
    if (distinctColumnCount(rows) > MAX_DATASET_COLUMNS) {
      context.addIssue({ code: 'custom', message: 'Chart data cannot exceed 50 columns' });
    }
  });

const commonShape = {
  version: z.literal('1'),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  data: chartDataSchema,
  axis: axisOptionsSchema.optional(),
  legend: legendOptionsSchema.optional(),
  format: formatOptionsSchema.optional(),
  theme: themeTokensSchema.optional(),
};

const keySchema = z.string().trim().min(1).max(64);
const seriesSchema = z.array(chartSeriesSchema).min(1).max(50);

const kpiSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('kpi'),
  valueKey: keySchema,
});
const tableSpecSchema = z.strictObject({ ...commonShape, type: z.literal('table') });
const lineSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('line'),
  xKey: keySchema,
  series: seriesSchema,
});
const areaSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('area'),
  xKey: keySchema,
  series: seriesSchema,
});
const barSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('bar'),
  xKey: keySchema,
  series: seriesSchema,
});
const stackedBarSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('stacked-bar'),
  xKey: keySchema,
  series: z.array(stackedChartSeriesSchema).min(1).max(50),
});
const pieSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('pie'),
  categoryKey: keySchema,
  valueKey: keySchema,
});
const donutSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('donut'),
  categoryKey: keySchema,
  valueKey: keySchema,
});
const scatterSpecSchema = z.strictObject({
  ...commonShape,
  type: z.literal('scatter'),
  xKey: keySchema,
  series: seriesSchema,
});

function hasColumn(rows: ScalarRow[], column: string): boolean {
  return rows.some((row) => Object.prototype.hasOwnProperty.call(row, column));
}

function hasNumericData(rows: ScalarRow[], column: string): boolean {
  const values = rows
    .filter((row) => Object.prototype.hasOwnProperty.call(row, column))
    .map((row) => row[column])
    .filter((value) => value !== null);
  return values.length > 0 && values.every((value) => typeof value === 'number');
}

export const chartSpecV1Schema = z
  .discriminatedUnion('type', [
    kpiSpecSchema,
    tableSpecSchema,
    lineSpecSchema,
    areaSpecSchema,
    barSpecSchema,
    stackedBarSpecSchema,
    pieSpecSchema,
    donutSpecSchema,
    scatterSpecSchema,
  ])
  .superRefine((spec, context) => {
    const checkKey = (key: string, path: 'xKey' | 'categoryKey' | 'valueKey', numeric = false) => {
      if (!hasColumn(spec.data, key)) {
        context.addIssue({ code: 'custom', message: `Unknown data key: ${key}`, path: [path] });
      } else if (numeric && !hasNumericData(spec.data, key)) {
        context.addIssue({
          code: 'custom',
          message: `${path} must reference numeric data`,
          path: [path],
        });
      }
    };
    const checkSeries = (series: readonly { key: string }[]) => {
      series.forEach((item, index) => {
        if (!hasNumericData(spec.data, item.key)) {
          context.addIssue({
            code: 'custom',
            message: `Series key must reference numeric data: ${item.key}`,
            path: ['series', index, 'key'],
          });
        }
      });
    };

    switch (spec.type) {
      case 'kpi':
        checkKey(spec.valueKey, 'valueKey', true);
        break;
      case 'line':
      case 'area':
      case 'bar':
      case 'stacked-bar':
        checkKey(spec.xKey, 'xKey');
        checkSeries(spec.series);
        break;
      case 'pie':
      case 'donut':
        checkKey(spec.categoryKey, 'categoryKey');
        checkKey(spec.valueKey, 'valueKey', true);
        break;
      case 'scatter':
        checkKey(spec.xKey, 'xKey', true);
        checkSeries(spec.series);
        break;
      case 'table':
        break;
    }
  });

export type ChartType = z.infer<typeof chartTypeSchema>;
export type ChartSeries = z.infer<typeof chartSeriesSchema>;
export type StackedChartSeries = z.infer<typeof stackedChartSeriesSchema>;
export type ChartSpecV1 = z.infer<typeof chartSpecV1Schema>;
