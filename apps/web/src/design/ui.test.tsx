import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_FINDINGS, SIGNUPS_ROWS, SIGNUPS_SPEC, STATE_ROWS } from './samples';
import { ButtonLink, CodeBlock, Dialog, Segmented, Tabs, Toggle, tokenizeLine } from './ui';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

describe('design primitives', () => {
  it('tokenizes json, html, yaml and shell lines', () => {
    expect(tokenizeLine('  "type": "line",', 'json').map((t) => t.kind)).toEqual([
      'plain',
      'key',
      'punct',
      'plain',
      'string',
      'punct',
    ]);
    expect(tokenizeLine('<plotlume-chart src="a.json">', 'html').map((t) => t.kind)).toEqual([
      'tag',
      'plain',
      'plain',
      'punct',
      'string',
      'tag',
    ]);
    expect(tokenizeLine('    api-key: ${{ secrets.KEY }}', 'yaml').map((t) => t.kind)).toEqual([
      'plain',
      'key',
      'punct',
      'plain',
      'number',
    ]);
    expect(
      tokenizeLine('npx plotlume export --svg', 'shell')
        .filter((t) => t.kind === 'flag')
        .map((t) => t.text),
    ).toEqual(['--svg']);
  });

  it('renders a code window that copies its code', async () => {
    const writeText = vi.mocked(navigator.clipboard.writeText);
    render(<CodeBlock filename="index.html" language="html" code={'<a href="x">'} />);
    expect(screen.getByText('index.html')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy index.html' }));
    expect(writeText).toHaveBeenCalledWith('<a href="x">');
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy();
  });

  it('drives segmented controls, tabs and toggles', () => {
    const onSegment = vi.fn();
    const onTab = vi.fn();
    const onToggle = vi.fn();
    render(
      <>
        <Segmented
          label="Mode"
          value="flash"
          onChange={onSegment}
          options={[
            { value: 'flash', label: 'Flash' },
            { value: 'pro', label: 'Pro' },
          ]}
        />
        <Tabs
          label="Panels"
          value="a"
          onChange={onTab}
          tabs={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ]}
        />
        <Toggle label="create_chart" checked onChange={onToggle} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Flash' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Pro' }));
    fireEvent.click(screen.getByRole('tab', { name: 'B' }));
    fireEvent.click(screen.getByRole('switch', { name: 'create_chart' }));
    expect(onSegment).toHaveBeenCalledWith('pro');
    expect(onTab).toHaveBeenCalledWith('b');
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('closes dialogs with Escape and renders router links', () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <Dialog title="Publish chart" onClose={onClose}>
          <ButtonLink to="/app/studio">Open the studio</ButtonLink>
        </Dialog>
      </MemoryRouter>,
    );
    expect(screen.getByRole('dialog', { name: 'Publish chart' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open the studio' }).getAttribute('href')).toBe(
      '/app/studio',
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('samples', () => {
  it('keeps the sample data consistent with its findings', () => {
    const values = SIGNUPS_ROWS.map((row) => row['signups'] as number);
    expect(values).toHaveLength(26);
    expect((values[25]! / values[0]!).toFixed(1)).toBe('2.8');
    expect(Math.round((values[13]! / values[12]! - 1) * 100)).toBe(69);
    expect(1200 - values[25]!).toBe(32);
    expect(SIGNUPS_FINDINGS).toHaveLength(3);
    expect(STATE_ROWS).toHaveLength(51);
    expect(chartSpecV2Schema.safeParse(SIGNUPS_SPEC).success).toBe(true);
  });
});
