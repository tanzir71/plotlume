import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { columnRoles, DataPanel } from './DataPanel';
import { sampleSession } from './model';

describe('DataPanel', () => {
  it('lists the file, column roles, plan and a shortened result', () => {
    const { dataset, spec } = sampleSession('signups');
    const { container } = renderPage(
      <DataPanel dataset={dataset} spec={spec} onUpload={vi.fn()} />,
    );
    expect(screen.getByText('signups.csv')).toBeTruthy();
    expect(screen.getByText(/26 rows · 4 columns · 1\.2 KB/)).toBeTruthy();
    expect(container.querySelectorAll('.st-data-columns li[data-used="true"]')).toHaveLength(2);
    expect(screen.getByText('Sum signups')).toBeTruthy();
    expect(container.querySelectorAll('.st-data-table tbody tr')).toHaveLength(6);
    expect(screen.getByText('1,168')).toBeTruthy();
  });

  it('names the channels a column fills', () => {
    expect(columnRoles(SIGNUPS_SPEC, 'week_of')).toEqual(['x']);
    expect(columnRoles(SIGNUPS_SPEC, 'signups')).toEqual(['y']);
    expect(columnRoles(SIGNUPS_SPEC, 'plan')).toEqual([]);
  });

  it('passes a chosen file to onUpload', () => {
    const onUpload = vi.fn();
    const { dataset, spec } = sampleSession('latency');
    const { container } = renderPage(
      <DataPanel dataset={dataset} spec={spec} onUpload={onUpload} />,
    );
    const file = new File(['a,b\n1,2'], 'next.csv', { type: 'text/csv' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(onUpload).toHaveBeenCalledWith(file);
  });
});
