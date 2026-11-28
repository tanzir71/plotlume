import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { Inspector, quickTypes } from './Inspector';
import { sampleSession } from './model';

function renderInspector() {
  const dispatch = vi.fn();
  const onBrowse = vi.fn();
  const onPreviewTheme = vi.fn();
  const { spec, findings } = sampleSession('signups');
  renderPage(
    <Inspector
      spec={spec}
      findings={findings}
      previewTheme="light"
      onPreviewTheme={onPreviewTheme}
      dispatch={dispatch}
      onBrowse={onBrowse}
    />,
  );
  return { dispatch, onBrowse, onPreviewTheme };
}

describe('Inspector', () => {
  it('offers the quick types and the full browser', () => {
    const { dispatch, onBrowse } = renderInspector();
    expect(quickTypes(SIGNUPS_SPEC)).toEqual(['area', 'line', 'histogram', 'table']);
    expect(screen.getByRole('button', { name: 'Area' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Line' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'setChartType', chartType: 'line' });
    fireEvent.click(screen.getByRole('button', { name: /Browse all 46 types/ }));
    expect(onBrowse).toHaveBeenCalled();
  });

  it('edits the encoding, axis and annotations', () => {
    const { dispatch } = renderInspector();
    fireEvent.change(screen.getByRole('combobox', { name: 'Y axis' }), {
      target: { value: 'auto' },
    });
    expect(dispatch).toHaveBeenCalledWith({ type: 'setYMin', min: null });
    fireEvent.change(screen.getByRole('combobox', { name: 'X' }), { target: { value: 'signups' } });
    expect(dispatch.mock.calls.map((call) => call[0])).toContainEqual({
      type: 'setEncoding',
      channel: 'x',
      column: 'signups',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove v2 launch · 1,084' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'removeAnnotation', index: 0 });
  });

  it('counts warnings on the Checks tab and switches the preview theme', () => {
    const { onPreviewTheme, dispatch } = renderInspector();
    fireEvent.click(screen.getByRole('tab', { name: 'Checks · 1' }));
    expect(screen.getByText(/Goal 1,200 isn’t in your data/)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Style' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(onPreviewTheme).toHaveBeenCalledWith('dark');
    fireEvent.click(screen.getByRole('switch', { name: 'Show legend' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'setLegend', show: false });
  });
});
