import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ChartCanvas } from './ChartCanvas';
import { sampleSession } from './model';

describe('ChartCanvas', () => {
  it('draws the chart with its verified findings', () => {
    const { spec, findings } = sampleSession('signups');
    const { container } = renderPage(
      <ChartCanvas
        spec={spec}
        findings={findings}
        theme="light"
        onRegenerate={vi.fn()}
        onAcceptCorrection={vi.fn()}
        onRemoveFinding={vi.fn()}
      />,
    );
    expect(container.querySelector('.st-canvas svg')).toBeTruthy();
    expect(screen.getByText('3 of 3 verified')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers the correction for a flagged finding', () => {
    const { spec, findings } = sampleSession('revenue');
    const onAccept = vi.fn();
    const onRemove = vi.fn();
    renderPage(
      <ChartCanvas
        spec={spec}
        findings={findings}
        theme="dark"
        onRegenerate={vi.fn()}
        onAcceptCorrection={onAccept}
        onRemoveFinding={onRemove}
      />,
    );
    expect(screen.getByText('1 of 2 verified')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('One finding didn’t match your data');
    fireEvent.click(screen.getByRole('button', { name: 'Use the correct number' }));
    expect(onAccept).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove finding' }));
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it('explains empty findings', () => {
    const { spec } = sampleSession('latency');
    renderPage(
      <ChartCanvas
        spec={spec}
        findings={[]}
        theme="light"
        onRegenerate={vi.fn()}
        onAcceptCorrection={vi.fn()}
        onRemoveFinding={vi.fn()}
      />,
    );
    expect(screen.getByText(/No findings yet/)).toBeTruthy();
  });
});
