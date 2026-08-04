import { z } from 'zod';

import { axisOptionsSchema, formatOptionsSchema, legendOptionsSchema } from './chart-options.js';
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

export const chartSeriesSchema = z.strictObject({
  key: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  color: cssColorSchema.optional(),
  stackId: z.string().trim().min(1).max(64).optional(),
});

const chartSpecShape = {
  version: z.literal('1'),
  type: chartTypeSchema,
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  data: scalarRowsSchema.min(1).max(2_000),
  xKey: z.string().trim().min(1).max(64).optional(),
  categoryKey: z.string().trim().min(1).max(64).optional(),
  valueKey: z.string().trim().min(1).max(64).optional(),
  series: z.array(chartSeriesSchema).min(1).max(50).optional(),
  axis: axisOptionsSchema.optional(),
  legend: legendOptionsSchema.optional(),
  format: formatOptionsSchema.optional(),
  theme: themeTokensSchema.optional(),
};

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

export const chartSpecV1Schema = z.strictObject(chartSpecShape).superRefine((spec, context) => {
  const requireKey = (name: 'xKey' | 'categoryKey' | 'valueKey'): string | undefined => {
    const key = spec[name];
    if (!key) {
      context.addIssue({
        code: 'custom',
        message: `${name} is required for ${spec.type}`,
        path: [name],
      });
      return undefined;
    }
    if (!hasColumn(spec.data, key)) {
      context.addIssue({ code: 'custom', message: `Unknown data key: ${key}`, path: [name] });
    }
    return key;
  };
  const requireSeries = (): void => {
    if (!spec.series?.length) {
      context.addIssue({
        code: 'custom',
        message: `series is required for ${spec.type}`,
        path: ['series'],
      });
      return;
    }
    for (const [index, series] of spec.series.entries()) {
      if (!hasNumericData(spec.data, series.key)) {
        context.addIssue({
          code: 'custom',
          message: `Series key must reference numeric data: ${series.key}`,
          path: ['series', index, 'key'],
        });
      }
    }
  };

  if (['line', 'area', 'bar', 'stacked-bar'].includes(spec.type)) {
    requireKey('xKey');
    requireSeries();
  } else if (spec.type === 'pie' || spec.type === 'donut') {
    requireKey('categoryKey');
    const valueKey = requireKey('valueKey');
    if (valueKey && !hasNumericData(spec.data, valueKey)) {
      context.addIssue({
        code: 'custom',
        message: 'valueKey must reference numeric data',
        path: ['valueKey'],
      });
    }
  } else if (spec.type === 'scatter') {
    const xKey = requireKey('xKey');
    if (xKey && !hasNumericData(spec.data, xKey)) {
      context.addIssue({
        code: 'custom',
        message: 'xKey must reference numeric data',
        path: ['xKey'],
      });
    }
    requireSeries();
  } else if (spec.type === 'kpi') {
    const valueKey = requireKey('valueKey');
    if (valueKey && !hasNumericData(spec.data, valueKey)) {
      context.addIssue({
        code: 'custom',
        message: 'valueKey must reference numeric data',
        path: ['valueKey'],
      });
    }
  }
});

export type ChartType = z.infer<typeof chartTypeSchema>;
export type ChartSeries = z.infer<typeof chartSeriesSchema>;
export type ChartSpecV1 = z.infer<typeof chartSpecV1Schema>;
