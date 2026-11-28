import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PortableChart } from './PortableChart';

describe('PortableChart', () => {
  it('renders the portable svg for a v2 spec', () => {
    render(<PortableChart spec={FIXTURES_V2.donut.spec} theme="dark" idPrefix="t1" />);
    const chart = screen.getByTestId('portable-chart-donut');
    expect(chart.querySelectorAll('[data-pl-mark="slice"]')).toHaveLength(5);
    expect(chart.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 560 360');
    expect(chart.querySelector('rect')?.getAttribute('fill')).toBe('#181b1e');
  });

  it('shows the render error instead of throwing', () => {
    render(<PortableChart spec={{ version: '2', type: 'pie' }} theme="light" />);
    expect(screen.getByRole('alert').textContent).toBe('Chart spec is not a valid v2 spec');
  });
});
