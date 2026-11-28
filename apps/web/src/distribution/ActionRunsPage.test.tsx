import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ACTION_RUNS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { ActionRunsPage, WORKFLOW_YAML } from './ActionRunsPage';

describe('ActionRunsPage', () => {
  it('shows the setup steps, workflow and sample runs', () => {
    const { container } = renderPage(<ActionRunsPage />, '/app/action');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Keep charts current with GitHub Actions' }),
    ).toBeTruthy();
    expect(screen.getByText('Preview')).toBeTruthy();
    expect(WORKFLOW_YAML).toContain('uses: plotlume/action@v1');
    expect(screen.getByRole('button', { name: 'Copy workflow' })).toBeTruthy();
    expect(container.querySelectorAll('.dist-runs li')).toHaveLength(ACTION_RUNS.length);
    expect(screen.getByLabelText('Failed')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Create an API key' }).getAttribute('href')).toBe(
      '/app/api-keys',
    );
  });
});
