import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AuthRuntimeProvider } from '../auth/AuthRuntime';
import { ThemeProvider } from '../theme/ThemeProvider';
import { GalleryPage } from './GalleryPage';

function renderGallery() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <AuthRuntimeProvider value={{ status: 'unconfigured' }}>
          <GalleryPage />
        </AuthRuntimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('GalleryPage', () => {
  it('renders all 46 chart types', () => {
    renderGallery();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '46 chart types. One portable spec.',
    );
    expect(document.querySelectorAll('.gallery-card')).toHaveLength(46);
    expect(screen.getByTestId('portable-chart-sankey')).toBeTruthy();
  });

  it('filters by family', () => {
    renderGallery();
    fireEvent.click(screen.getByRole('tab', { name: 'Maps' }));
    expect(document.querySelectorAll('.gallery-card')).toHaveLength(4);
    expect(screen.getByRole('tab', { name: 'Maps' }).getAttribute('aria-selected')).toBe('true');
  });

  it('copies the embed snippet', async () => {
    renderGallery();
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy embed code' })[0]!);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy());
    const written = (
      navigator.clipboard.writeText as unknown as { mock: { calls: string[][] } }
    ).mock.calls.at(-1)?.[0];
    expect(written).toContain('<plotlume-chart>');
  });
});
