import { z } from 'zod';

const axisSideSchema = z.strictObject({
  label: z.string().trim().min(1).max(80).optional(),
  scale: z.enum(['auto', 'band', 'linear', 'time']).optional(),
  show: z.boolean().optional(),
  showGrid: z.boolean().optional(),
  min: z.union([z.number().finite(), z.literal('auto')]).optional(),
  max: z.union([z.number().finite(), z.literal('auto')]).optional(),
});

export const axisOptionsSchema = z.strictObject({
  x: axisSideSchema.optional(),
  y: axisSideSchema.optional(),
});

export const legendOptionsSchema = z.strictObject({
  show: z.boolean(),
  position: z.enum(['top', 'right', 'bottom', 'left']),
});

const valueFormatSchema = z
  .strictObject({
    style: z.enum(['decimal', 'percent', 'currency']).optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    minimumFractionDigits: z.number().int().min(0).max(20).optional(),
    maximumFractionDigits: z.number().int().min(0).max(20).optional(),
    notation: z.enum(['standard', 'compact']).optional(),
  })
  .refine((format) => format.style === 'currency' || format.currency === undefined, {
    message: 'currency requires currency style',
    path: ['currency'],
  });

export const formatOptionsSchema = z.strictObject({
  locale: z
    .string()
    .regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/)
    .optional(),
  value: valueFormatSchema.optional(),
  date: z
    .strictObject({
      year: z.enum(['numeric', '2-digit']).optional(),
      month: z.enum(['numeric', '2-digit', 'short', 'long']).optional(),
      day: z.enum(['numeric', '2-digit']).optional(),
    })
    .optional(),
});

export type AxisOptions = z.infer<typeof axisOptionsSchema>;
export type LegendOptions = z.infer<typeof legendOptionsSchema>;
export type FormatOptions = z.infer<typeof formatOptionsSchema>;
