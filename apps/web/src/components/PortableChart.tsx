import type { ChromeMode } from '@plotlume/contracts/render-api';
import { RenderError, renderChart } from '@plotlume/render';
import { useMemo } from 'react';

export interface PortableChartProps {
  /** A chart spec v2 (validated by renderChart). */
  spec: unknown;
  theme: 'light' | 'dark';
  width?: number;
  height?: number;
  chrome?: ChromeMode;
  /** Unique per page so SVG ids do not collide. */
  idPrefix?: string;
}

/** Renders a v2 spec with the portable SVG renderer. Shows the error message instead of throwing. */
export function PortableChart({
  spec,
  theme,
  width = 560,
  height = 360,
  chrome = 'full',
  idPrefix = 'pc',
}: PortableChartProps) {
  const result = useMemo(() => {
    try {
      const rendered = renderChart(spec, { theme, width, height, chrome, idPrefix });
      return { svg: rendered.svg, type: rendered.type as string, error: null };
    } catch (error) {
      return {
        svg: '',
        type: 'error',
        error: error instanceof RenderError ? error.message : 'This chart could not be rendered.',
      };
    }
  }, [spec, theme, width, height, chrome, idPrefix]);
  if (result.error !== null) {
    return (
      <p role="alert" className="portable-chart-error">
        {result.error}
      </p>
    );
  }
  return (
    <div
      className="portable-chart"
      data-testid={`portable-chart-${result.type}`}
      dangerouslySetInnerHTML={{ __html: result.svg }}
    />
  );
}
