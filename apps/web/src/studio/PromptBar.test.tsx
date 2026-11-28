import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { PromptBar } from './PromptBar';

describe('PromptBar', () => {
  it('submits typed prompts and suggestions with the credit estimate', () => {
    const onSubmit = vi.fn();
    const onMode = vi.fn();
    renderPage(
      <PromptBar
        mode="pro"
        onMode={onMode}
        credits={842}
        placeholder="Ask"
        suggestions={['Show as bars']}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByText('≈4 credits')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Ask for a change' }), {
      target: { value: 'Make it a KPI' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith('Make it a KPI');
    fireEvent.click(screen.getByRole('button', { name: 'Show as bars' }));
    expect(onSubmit).toHaveBeenCalledWith('Show as bars');
    fireEvent.click(screen.getByRole('button', { name: 'Flash' }));
    expect(onMode).toHaveBeenCalledWith('flash');
  });

  it('blocks prompts when credits run out', () => {
    const onSubmit = vi.fn();
    renderPage(
      <PromptBar
        mode="flash"
        onMode={vi.fn()}
        credits={0}
        placeholder="Ask"
        suggestions={['Show as bars']}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByRole('status').textContent).toContain('You’re out of credits');
    expect(screen.getByRole('link', { name: 'Buy credits' }).getAttribute('href')).toBe(
      '/app/billing',
    );
    expect(
      (screen.getByRole('textbox', { name: 'Ask for a change' }) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(screen.getByText('0 left')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Show as bars' })).toBeNull();
  });
});
