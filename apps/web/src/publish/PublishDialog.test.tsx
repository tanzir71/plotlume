import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_FINDINGS, SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { PublishDialog } from './PublishDialog';

const findings = SIGNUPS_FINDINGS.map((finding) => ({ ...finding, status: 'verified' }));

function renderDialog(chartId: string | null = null) {
  const onClose = vi.fn();
  renderPage(
    <PublishDialog
      spec={SIGNUPS_SPEC}
      title="Weekly signups"
      version={3}
      findings={findings}
      chartId={chartId}
      onClose={onClose}
    />,
  );
  return onClose;
}

describe('PublishDialog', () => {
  it('starts on the website snippet with the web component', () => {
    renderDialog();
    expect(screen.getByRole('dialog').textContent).toContain('Weekly signups · v3');
    expect(screen.getByRole('figure').textContent).toContain('charts/weekly-signups.plot.json');
    expect(screen.getByRole('button', { name: 'Copy snippet' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Public' }));
    expect(screen.getByText(/indexed by search engines\./)).toBeTruthy();
  });

  it('explains hosted links before the chart has an id', () => {
    renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'iframe' }));
    expect(screen.getByRole('note').textContent).toContain(
      'Hosted links appear once the chart is published',
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Image URL' }));
    expect(screen.getByRole('note')).toBeTruthy();
  });

  it('uses the hosted id for iframes and image URLs', () => {
    renderDialog('7xk9');
    fireEvent.click(screen.getByRole('button', { name: 'iframe' }));
    expect(screen.getByRole('figure').textContent).toContain('https://plotlume.com/e/7xk9?v=3');
    fireEvent.click(screen.getByRole('button', { name: 'Always latest' }));
    expect(screen.getByRole('figure').textContent).toContain('https://plotlume.com/e/7xk9"');
    fireEvent.click(screen.getByRole('tab', { name: 'Image URL' }));
    expect(screen.getByRole('figure').textContent).toContain('https://plotlume.com/c/7xk9/v3.svg');
  });

  it('shows README previews and the file list', () => {
    const { container } = renderPage(
      <PublishDialog
        spec={SIGNUPS_SPEC}
        title="Weekly signups"
        version={3}
        findings={findings}
        chartId={null}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'README' }));
    expect(container.querySelectorAll('.pb-preview svg')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Copy markdown' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Files' }));
    expect(screen.getAllByRole('button', { name: /^Download weekly-signups\./ })).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Download all' })).toBeTruthy();
  });

  it('closes with Escape', () => {
    const onClose = renderDialog();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
