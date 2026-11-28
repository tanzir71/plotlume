import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { Receipts } from './Receipts';

describe('Receipts', () => {
  it('highlights the two rows the finding cites and shows the check', () => {
    const { container } = renderPage(<Receipts />);
    const cited = [...container.querySelectorAll('tr.is-cited')].map(
      (row) => row.firstElementChild?.textContent,
    );
    expect(cited).toEqual(['13', '14']);
    expect(container.querySelectorAll('.lp-receipt-table tbody tr')).toHaveLength(4);
    expect(screen.getByText(/1,084 ÷ 640/)).toBeTruthy();
    expect(screen.getByText('match')).toBeTruthy();
  });

  it('explains the three guarantees', () => {
    renderPage(<Receipts />);
    for (const name of [
      'Recomputed, not trusted',
      'Misleading-chart checks',
      'Your rows stay yours',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
  });
});
