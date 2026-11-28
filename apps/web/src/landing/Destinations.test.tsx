import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { DESTINATIONS, Destinations } from './Destinations';

describe('Destinations', () => {
  it('lists five destinations with a copyable snippet each', () => {
    renderPage(<Destinations />);
    expect(DESTINATIONS).toHaveLength(5);
    for (const item of DESTINATIONS) {
      expect(screen.getByRole('heading', { name: new RegExp(item.title) })).toBeTruthy();
      expect(screen.getByRole('button', { name: `Copy ${item.filename}` })).toBeTruthy();
    }
  });

  it('tags the three destinations that are not live yet as Preview', () => {
    renderPage(<Destinations />);
    expect(screen.getAllByText('Preview')).toHaveLength(3);
    expect(DESTINATIONS.filter((item) => item.preview).map((item) => item.title)).toEqual([
      'Builds and CI',
      'AI agents',
      'Everywhere else',
    ]);
  });
});
