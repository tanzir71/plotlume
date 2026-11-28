import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { COMPARISON_ROWS, Comparison } from './Comparison';

describe('Comparison', () => {
  it('compares four tools across eight rows', () => {
    const { container } = renderPage(<Comparison />);
    expect(screen.getByRole('heading', { name: 'Where Plotlume fits.' })).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Feature',
      'Plotlume',
      'Datawrapper',
      'Flourish',
      'Tako',
    ]);
    expect(screen.getAllByRole('rowheader')).toHaveLength(8);
    expect(container.querySelectorAll('td.is-ours')).toHaveLength(COMPARISON_ROWS.length);
    expect(screen.getAllByLabelText('Yes')).toHaveLength(
      COMPARISON_ROWS.filter((row) => row.ours.strong).length,
    );
    expect(screen.getByText('$9 credit pack')).toBeTruthy();
    expect(container.textContent).not.toContain('$15');
  });
});
