import { z } from 'zod';

import {
  CHART_CATALOG,
  CHART_TYPES_V2,
  type ChartTypeV2,
  type EncodingChannel,
} from './chart-catalog.js';
import { axisOptionsSchema, formatOptionsSchema, legendOptionsSchema } from './chart-options.js';
import { distinctColumnCount, MAX_DATASET_COLUMNS } from './data-constraints.js';
import { scalarRowsSchema, scalarValueSchema, type ScalarRow } from './scalar.js';
import { themeTokensSchema } from './theme.js';

/**
 * Chart spec v2: one declarative, versioned document per chart, covering all 46 catalog types.
 * Data is row-oriented (`data`), and `encoding` maps channels to column names.
 * The spec never contains code, CSS, or renderer-specific props.
 */

export const chartTypeV2Schema = z.enum(CHART_TYPES_V2 as [ChartTypeV2, ...ChartTypeV2[]]);

const columnKey = z.string().trim().min(1).max(64);

export const seriesV2Schema = z.strictObject({
  key: columnKey,
  label: z.string().trim().min(1).max(120),
});

export const encodingV2Schema = z.strictObject({
  x: columnKey.optional(),
  y: columnKey.optional(),
  series: z.array(seriesV2Schema).min(1).max(6).optional(),
  category: columnKey.optional(),
  value: columnKey.optional(),
  label: columnKey.optional(),
  color: columnKey.optional(),
  size: columnKey.optional(),
  group: columnKey.optional(),
  start: columnKey.optional(),
  end: columnKey.optional(),
  source: columnKey.optional(),
  target: columnKey.optional(),
  goal: columnKey.optional(),
  region: columnKey.optional(),
  date: columnKey.optional(),
});

/** A labelled vertical marker at an x position (time and category axes). */
export const annotationV2Schema = z.strictObject({
  x: scalarValueSchema,
  label: z.string().trim().min(1).max(80),
});

/** A labelled straight line across the plot at a numeric value on one axis. */
export const referenceLineV2Schema = z.strictObject({
  axis: z.enum(['x', 'y']),
  value: z.number().finite(),
  label: z.string().trim().min(1).max(80),
});

export const chartOptionsV2Schema = z.strictObject({
  /** histogram: number of equal-width bins. Default 10. */
  bins: z.number().int().min(2).max(50).optional(),
  /** choropleth and symbol-map: base map. Default 'us-states'. */
  geography: z.enum(['us-states', 'world']).optional(),
  /** column, bar, lollipop, funnel, waterfall: print each value next to its mark. Default false. */
  showValues: z.boolean().optional(),
  /** column, bar, lollipop: order of rows. Default 'none' (data order). */
  sort: z.enum(['none', 'asc', 'desc']).optional(),
  /** donut: inner radius as a share of the outer radius. Default 0.6. */
  innerRadius: z.number().min(0.2).max(0.9).optional(),
});

function hasColumn(rows: readonly ScalarRow[], column: string): boolean {
  return rows.some((row) => Object.prototype.hasOwnProperty.call(row, column));
}

function hasNumericData(rows: readonly ScalarRow[], column: string): boolean {
  const values = rows
    .filter((row) => Object.prototype.hasOwnProperty.call(row, column))
    .map((row) => row[column])
    .filter((value) => value !== null);
  return values.length > 0 && values.every((value) => typeof value === 'number');
}

const chartDataV2Schema = scalarRowsSchema
  .min(1)
  .max(1_000)
  .superRefine((rows, context) => {
    if (distinctColumnCount(rows) > MAX_DATASET_COLUMNS) {
      context.addIssue({ code: 'custom', message: 'Chart data cannot exceed 50 columns' });
    }
  });

export const chartSpecV2Schema = z
  .strictObject({
    version: z.literal('2'),
    type: chartTypeV2Schema,
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(500),
    data: chartDataV2Schema,
    encoding: encodingV2Schema,
    options: chartOptionsV2Schema.optional(),
    /** Values of the category, label, region or series key to draw in the focus color; others are muted. */
    highlight: z.array(scalarValueSchema).max(20).optional(),
    annotations: z.array(annotationV2Schema).max(10).optional(),
    references: z.array(referenceLineV2Schema).max(5).optional(),
    axis: axisOptionsSchema.optional(),
    legend: legendOptionsSchema.optional(),
    format: formatOptionsSchema.optional(),
    theme: themeTokensSchema.optional(),
    /** Footnote, rendered as "Source: <source>". */
    source: z.string().trim().min(1).max(200).optional(),
  })
  .superRefine((spec, context) => {
    const info = CHART_CATALOG[spec.type];
    const encoding = spec.encoding as Partial<Record<EncodingChannel, unknown>>;
    for (const channel of info.required) {
      if (encoding[channel] === undefined) {
        context.addIssue({
          code: 'custom',
          message: `${spec.type} requires encoding.${channel}`,
          path: ['encoding', channel],
        });
      }
    }
    const series = spec.encoding.series;
    if (series && 'series' in info && info.series) {
      if (series.length < info.series.min || series.length > info.series.max) {
        context.addIssue({
          code: 'custom',
          message: `${spec.type} needs ${info.series.min} to ${info.series.max} series`,
          path: ['encoding', 'series'],
        });
      }
    }
    const numeric = new Set<EncodingChannel>(info.numeric);
    for (const [channel, column] of Object.entries(spec.encoding) as [EncodingChannel, unknown][]) {
      if (channel === 'series') {
        (column as { key: string }[]).forEach((item, index) => {
          if (!hasColumn(spec.data, item.key)) {
            context.addIssue({
              code: 'custom',
              message: `Unknown data key: ${item.key}`,
              path: ['encoding', 'series', index, 'key'],
            });
          } else if (numeric.has('series') && !hasNumericData(spec.data, item.key)) {
            context.addIssue({
              code: 'custom',
              message: `Series key must reference numeric data: ${item.key}`,
              path: ['encoding', 'series', index, 'key'],
            });
          }
        });
        continue;
      }
      const key = column as string;
      if (!hasColumn(spec.data, key)) {
        context.addIssue({
          code: 'custom',
          message: `Unknown data key: ${key}`,
          path: ['encoding', channel],
        });
      } else if (numeric.has(channel) && !hasNumericData(spec.data, key)) {
        context.addIssue({
          code: 'custom',
          message: `encoding.${channel} must reference numeric data`,
          path: ['encoding', channel],
        });
      }
    }
  });

export type SeriesV2 = z.infer<typeof seriesV2Schema>;
export type EncodingV2 = z.infer<typeof encodingV2Schema>;
export type AnnotationV2 = z.infer<typeof annotationV2Schema>;
export type ReferenceLineV2 = z.infer<typeof referenceLineV2Schema>;
export type ChartOptionsV2 = z.infer<typeof chartOptionsV2Schema>;
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
export type { ChartTypeV2 } from './chart-catalog.js';
