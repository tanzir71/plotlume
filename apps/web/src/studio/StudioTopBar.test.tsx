import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { StudioTopBar } from './StudioTopBar';

function renderBar(overrides: Partial<Parameters<typeof StudioTopBar>[0]> = {}) {
  const props = {
    workspace: 'acme',
    title: 'Weekly signups',
    version: 3,
    saved: true,
    credits: 842,
    onRename: vi.fn(),
    onPublish: vi.fn(),
    canPublish: true,
    ...overrides,
  };
  renderPage(<StudioTopBar {...props} />);
  return props;
}

describe('StudioTopBar', () => {
  it('shows the chart, version, save state and credits', () => {
    renderBar({ saved: false });
    expect(screen.getByText('Weekly signups')).toBeTruthy();
    expect(screen.getByText('v3 · draft')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Unsaved changes');
    expect(screen.getByRole('link', { name: /842/ }).getAttribute('href')).toBe('/app/billing');
    expect(screen.getByRole('list', { name: 'Versions' }).children).toHaveLength(3);
  });

  it('renames on Enter and publishes on click', () => {
    const props = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Rename chart' }));
    const input = screen.getByRole('textbox', { name: 'Chart name' });
    fireEvent.change(input, { target: { value: 'Signups' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onRename).toHaveBeenCalledWith('Signups');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(props.onPublish).toHaveBeenCalledTimes(1);
  });

  it('disables Publish when the chart cannot be published', () => {
    renderBar({ canPublish: false });
    expect((screen.getByRole('button', { name: 'Publish' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
