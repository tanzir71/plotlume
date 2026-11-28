import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { StudioPage } from './StudioPage';

describe('StudioPage', () => {
  it('opens on the first-run screen and loads a sample', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio');
    expect(screen.getByRole('heading', { name: 'Make your first chart' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Weekly signups/ }));
    expect(screen.getByRole('complementary', { name: 'Inspector' })).toBeTruthy();
    expect(screen.getByText('3 of 3 verified')).toBeTruthy();
  });

  it('applies prompts the preview understands and explains the rest', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?sample=signups');
    fireEvent.click(screen.getByRole('button', { name: 'Show as bars' }));
    expect(screen.getByRole('button', { name: /^Column$/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByText('841')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add last year' }));
    expect(screen.getByText(/needs the AI generator/)).toBeTruthy();
  });

  it('switches type from the browser and from the type query parameter', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?sample=signups&type=line');
    expect(screen.getByRole('button', { name: 'Line' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Browse all 46 types/ }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Numbers' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Table/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Use Table' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Table' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the review states from the state parameter', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?state=no-credits');
    expect(screen.getByText(/You’re out of credits/)).toBeTruthy();
  });

  it('shows the flagged finding and blocks Publish until it is resolved', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?state=flagged');
    const publish = screen.getByRole('button', { name: 'Publish' }) as HTMLButtonElement;
    expect(publish.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Use the correct number' }));
    expect(publish.disabled).toBe(false);
  });

  it('shows the too-large state', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?state=too-large');
    expect(
      screen.getByRole('heading', { name: 'That file is bigger than a chart needs' }),
    ).toBeTruthy();
  });

  it('loads an uploaded CSV with a recommended chart', async () => {
    const { container } = renderPage(<StudioPage stepMs={0} />, '/app/studio');
    const file = new File(
      ['month,orders\n2026-01,12\n2026-02,18\n2026-03,25\n'],
      'monthly_orders.csv',
      { type: 'text/csv' },
    );
    fireEvent.change(screen.getByLabelText('Choose a CSV or JSON file'), {
      target: { files: [file] },
    });
    await waitFor(() => expect(screen.getByText('monthly_orders.csv')).toBeTruthy());
    expect(screen.getByRole('navigation', { name: 'Chart' }).textContent).toContain(
      'Monthly orders',
    );
    expect(container.querySelector('.st-canvas svg')).toBeTruthy();
  });

  it('opens the publish dialog from the top bar', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?sample=signups');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(screen.getByRole('dialog').textContent).toContain('Publish chart');
  });
});
