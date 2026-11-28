import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ACTION_CONFIG, ACTION_LOG, ActionSection } from './ActionSection';

describe('ActionSection', () => {
  it('renders a dark band with the config, the stats and one run', () => {
    const { container } = renderPage(<ActionSection />);
    expect(container.querySelector('section')!.getAttribute('data-theme')).toBe('dark');
    expect(
      screen.getByRole('heading', { name: 'Charts that keep themselves current.' }),
    ).toBeTruthy();
    expect(screen.getByText('Preview')).toBeTruthy();
    expect(container.querySelector('.pl-code')!.textContent).toContain(
      'outputs: [svg, svg-dark, png, spec]',
    );
    expect(ACTION_CONFIG).toContain('schedule: "0 6 * * 1"');
    expect(container.querySelectorAll('.lp-action-table tr')).toHaveLength(ACTION_LOG.length);
    expect(screen.getAllByText('cache hit')).toHaveLength(2);
    expect(screen.getByText('credits when the data hasn’t changed')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Use the template repo/ }).getAttribute('href')).toBe(
      'https://github.com/plotlume/plotlume',
    );
  });
});
