import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ThemeControl, ThemeProvider, useTheme } from './ThemeProvider';

function Probe() {
  const { theme, resolvedTheme } = useTheme();
  return (
    <output data-testid="theme-probe">
      {theme}:{resolvedTheme}
    </output>
  );
}

describe('ThemeProvider', () => {
  it('keeps the server and first client render deterministic when a stored theme exists', () => {
    localStorage.setItem('plotlume-theme', 'dark');
    try {
      const markup = renderToString(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );

      const textMarkup = markup.replaceAll('<!-- -->', '');
      expect(textMarkup).toContain('system:light');
      expect(textMarkup).not.toContain('dark:dark');
    } finally {
      localStorage.clear();
    }
  });

  it('supports and persists light, dark, and safely resolved system preference', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeControl />
        <Probe />
      </ThemeProvider>,
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'system');
    expect(screen.getByTestId('theme-probe').textContent).toBe('system:light');
    expect(localStorage.getItem('plotlume-theme')).toBe('system');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
