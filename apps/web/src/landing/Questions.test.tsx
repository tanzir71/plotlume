import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { QUESTIONS, Questions } from './Questions';

describe('Questions', () => {
  it('shows every answer without a disclosure', () => {
    const { container } = renderPage(<Questions />);
    expect(container.querySelectorAll('dt')).toHaveLength(QUESTIONS.length);
    expect(container.querySelector('details')).toBeNull();
    expect(screen.getByText(QUESTIONS[0].a)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Open an issue on GitHub.' }).getAttribute('href'),
    ).toBe('https://github.com/plotlume/plotlume/issues');
  });
});
