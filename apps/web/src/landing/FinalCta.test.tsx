import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { FinalCta } from './FinalCta';

describe('FinalCta', () => {
  it('closes with the studio and docs links', () => {
    renderPage(<FinalCta />);
    expect(
      screen.getByRole('heading', { name: /Your next chart\s*is one commit away\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: /Open the studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByRole('link', { name: 'Read the docs' }).getAttribute('href')).toBe('/docs');
  });
});
