import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { TypeBrowser, typeNeeds } from './TypeBrowser';

function renderBrowser() {
  const onUse = vi.fn();
  const onClose = vi.fn();
  renderPage(
    <TypeBrowser spec={SIGNUPS_SPEC} datasetName="signups.csv" onClose={onClose} onUse={onUse} />,
  );
  return { onUse, onClose };
}

describe('TypeBrowser', () => {
  it('recommends three types and picks one', () => {
    const { onUse } = renderBrowser();
    const recommended = screen.getByRole('region', { name: 'Recommended for this data' });
    expect(within(recommended).getAllByRole('button')).toHaveLength(3);
    fireEvent.click(within(recommended).getByRole('button', { name: /Line/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Use Line' }));
    expect(onUse).toHaveBeenCalledWith('line');
  });

  it('disables types the data cannot draw and explains what maps need', () => {
    renderBrowser();
    fireEvent.click(screen.getByRole('tab', { name: 'Maps' }));
    expect(screen.getByRole('note').textContent).toContain('Maps charts need different columns');
    const tile = screen.getByRole('button', { name: /Tile grid map/ }) as HTMLButtonElement;
    expect(tile.disabled).toBe(true);
    expect(typeNeeds('tile-grid-map')).toBe(
      'Needs region names or codes and a numeric value column',
    );
  });

  it('filters by search and closes', () => {
    const { onClose } = renderBrowser();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search chart types' }), {
      target: { value: 'funnel' },
    });
    expect(screen.queryByRole('region', { name: 'Recommended for this data' })).toBeNull();
    expect(screen.getByRole('button', { name: /Funnel/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Line/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
