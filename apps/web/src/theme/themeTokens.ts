import type { ThemeTokens } from '@plotlume/contracts';
import type { CSSProperties } from 'react';

type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

export function themeTokenStyle(theme: ThemeTokens | null | undefined): ThemeStyle | undefined {
  if (!theme) return undefined;
  const style: ThemeStyle = {
    background: 'var(--background)',
    color: 'var(--foreground)',
    fontFamily: 'var(--font-family)',
    borderRadius: 'var(--radius)',
    '--background': theme.background,
    '--foreground': theme.foreground,
    '--card': theme.background,
    '--muted': `color-mix(in srgb, ${theme.foreground} 7%, ${theme.background})`,
    '--muted-foreground': theme.foreground,
    '--primary': theme.accent,
    '--primary-strong': theme.accent,
    '--border': `color-mix(in srgb, ${theme.foreground} 12%, transparent)`,
    '--border-strong': `color-mix(in srgb, ${theme.foreground} 24%, transparent)`,
    '--chart-grid': theme.grid,
    '--chart-axis': theme.foreground,
    '--font-family':
      theme.font === 'geist'
        ? "'Geist Variable', Geist, system-ui, sans-serif"
        : 'system-ui, sans-serif',
    '--radius': `${theme.radius}px`,
  };
  for (let index = 0; index < 8; index += 1) {
    style[`--chart-${index + 1}`] = theme.palette[index % theme.palette.length]!;
  }
  return style;
}
