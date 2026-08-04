import { z } from 'zod';

import { isCssColor } from './colors.js';

export const cssColorSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .refine(isCssColor, 'Invalid CSS color');

export const themeTokensSchema = z.strictObject({
  mode: z.enum(['light', 'dark']),
  accent: cssColorSchema,
  background: cssColorSchema,
  foreground: cssColorSchema,
  grid: cssColorSchema,
  palette: z.array(cssColorSchema).min(1).max(8),
  font: z.enum(['geist', 'system']),
  radius: z.number().finite().min(0).max(12),
});

export type ThemeTokens = z.infer<typeof themeTokensSchema>;
