import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { EmptyState, GeneratingState, TooLargeState } from './StudioStates';

describe('studio states', () => {
  it('starts from a sample or a file on first run', () => {
    const onSample = vi.fn();
    const onUpload = vi.fn();
    renderPage(
      <EmptyState
        heading="Make your first chart"
        onSample={onSample}
        onUpload={onUpload}
        error={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /API latency by region/ }));
    expect(onSample).toHaveBeenCalledWith('latency');
    const file = new File(['a,b\n1,2'], 'data.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText('Choose a CSV or JSON file'), {
      target: { files: [file] },
    });
    expect(onUpload).toHaveBeenCalledWith(file);
  });

  it('marks finished, running and waiting steps', () => {
    const onCancel = vi.fn();
    const { container } = renderPage(<GeneratingState done={2} onCancel={onCancel} />);
    const states = [...container.querySelectorAll('li')].map((li) => li.getAttribute('data-state'));
    expect(states).toEqual(['done', 'done', 'running', 'waiting', 'waiting']);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('explains files over the limit', () => {
    const onReset = vi.fn();
    renderPage(
      <TooLargeState
        file={{ name: 'events.csv', byteSize: 8_808_038, rows: 412_118, columns: 9 }}
        onReset={onReset}
      />,
    );
    expect(screen.getByText(/8\.4 MB · 412,118 rows · 9 columns/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Choose another file' }));
    expect(onReset).toHaveBeenCalled();
  });
});
