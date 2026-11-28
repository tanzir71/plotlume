import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AGENT_TOOLS } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { AgentsPage, CLIENT_STEPS } from './AgentsPage';

describe('AgentsPage', () => {
  it('switches client instructions and toggles tools', () => {
    renderPage(<AgentsPage />, '/app/agents');
    expect(screen.getByText(CLIENT_STEPS.claude)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cursor' }));
    expect(screen.getByText(CLIENT_STEPS.cursor)).toBeTruthy();
    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(AGENT_TOOLS.length);
    const publish = screen.getByRole('switch', { name: 'publish_chart' });
    expect(publish.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(publish);
    expect(publish.getAttribute('aria-checked')).toBe('true');
    const limit = screen.getByRole('spinbutton', {
      name: 'Daily credit limit for agents',
    }) as HTMLInputElement;
    fireEvent.change(limit, { target: { value: '-5' } });
    expect(limit.value).toBe('0');
  });
});
