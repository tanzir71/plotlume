import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { OpenSpec, PACKAGES, SPEC_EXCERPT } from './OpenSpec';

describe('OpenSpec', () => {
  it('shows the spec file and the four MIT packages', () => {
    renderPage(<OpenSpec />);
    expect(
      screen.getByRole('heading', { name: /Open spec\.\s*Nothing to escape from\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy charts/signups.plot.json' })).toBeTruthy();
    for (const pkg of PACKAGES) expect(screen.getByText(pkg.name)).toBeTruthy();
    expect(screen.getAllByText('MIT')).toHaveLength(4);
  });

  it('shows an excerpt that is a valid spec once the data is complete', () => {
    const spec = JSON.parse(SPEC_EXCERPT.replace(', …]', ']')) as unknown;
    expect(chartSpecV2Schema.safeParse(spec).success).toBe(true);
  });
});
