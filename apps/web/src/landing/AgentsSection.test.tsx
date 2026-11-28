import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { AGENT_TOOL_ROWS, AgentsSection } from './AgentsSection';

describe('AgentsSection', () => {
  it('shows an agent conversation with two tool calls', () => {
    const { container } = renderPage(<AgentsSection />);
    expect(
      screen.getByRole('heading', { name: 'Agents can publish, not just sketch.' }),
    ).toBeTruthy();
    expect(container.querySelectorAll('.lp-agents-call')).toHaveLength(2);
    expect(screen.getByText(/plotlume · create_chart/)).toBeTruthy();
    expect(screen.getByText(/plotlume · export_chart/)).toBeTruthy();
  });

  it('lists the four default tools and links to the setup guide', () => {
    renderPage(<AgentsSection />);
    expect(screen.getAllByRole('rowheader').map((th) => th.textContent)).toEqual(
      AGENT_TOOL_ROWS.map((row) => row.name),
    );
    expect(screen.getByText(/4 tools on by default/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /MCP setup guide/ }).getAttribute('href')).toBe(
      '/app/agents',
    );
  });
});
