import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { chartSpecV1Schema, type ChartSpecV1, type ChartType } from '@plotlume/contracts';

import { ChartRenderer } from './ChartRenderer';

const data = [
  { label: 'A', x: 1, value: 12, other: 8 },
  { label: 'B', x: 2, value: 20, other: 10 },
];

function spec(type: ChartType): ChartSpecV1 {
  const common = {
    version: '1' as const,
    type,
    title: `${type} chart`,
    description: `${type} description`,
    data,
  };
  if (type === 'kpi') return { ...common, type, valueKey: 'value' };
  if (type === 'table') return { ...common, type };
  if (type === 'pie' || type === 'donut') {
    return { ...common, type, categoryKey: 'label', valueKey: 'value' };
  }
  if (type === 'scatter') {
    return { ...common, type, xKey: 'x', series: [{ key: 'value', label: 'Value' }] };
  }
  if (type === 'stacked-bar') {
    return {
      ...common,
      type,
      xKey: 'label',
      series: [
        { key: 'value', label: 'Value', stackId: 'total' },
        { key: 'other', label: 'Other', stackId: 'total' },
      ],
    };
  }
  return { ...common, type, xKey: 'label', series: [{ key: 'value', label: 'Value' }] };
}

describe('ChartRenderer', () => {
  it.each<ChartType>([
    'kpi',
    'table',
    'line',
    'area',
    'bar',
    'stacked-bar',
    'pie',
    'donut',
    'scatter',
  ])('renders the trusted %s contract accessibly', async (type) => {
    render(<ChartRenderer spec={spec(type)} />);
    expect(await screen.findByTestId(`chart-${type}`)).toBeTruthy();
    expect(screen.getByText(`${type} description`)).toBeTruthy();
  });

  it('rejects arbitrary Recharts props and functions at the schema boundary', () => {
    const result = chartSpecV1Schema.safeParse({
      ...spec('line'),
      content: () => 'untrusted',
      onClick: 'javascript:alert(1)',
    });
    expect(result.success).toBe(false);
  });

  it('uses unique accessible IDs for duplicate chart titles', () => {
    const { container } = render(
      <>
        <ChartRenderer spec={spec('line')} />
        <ChartRenderer spec={spec('line')} />
      </>,
    );
    const figures = Array.from(container.querySelectorAll('figure'));
    const labelledBy = figures.map((figure) => figure.getAttribute('aria-labelledby'));
    const describedBy = figures.map((figure) => figure.getAttribute('aria-describedby'));
    expect(new Set(labelledBy).size).toBe(2);
    expect(new Set(describedBy).size).toBe(2);
    for (const id of [...labelledBy, ...describedBy])
      expect(id && document.getElementById(id)).toBeTruthy();
  });
});
