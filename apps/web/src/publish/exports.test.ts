import { describe, expect, it } from 'vitest';

import { LATENCY_ROWS, SIGNUPS_FINDINGS, SIGNUPS_SPEC } from '../design/samples';
import {
  altText,
  chartSlug,
  exportFiles,
  formatSize,
  iframeSnippet,
  readmeSnippet,
  webComponentSnippet,
} from './exports';

describe('publish exports', () => {
  it('makes file slugs from titles', () => {
    expect(chartSlug('Weekly signups')).toBe('weekly-signups');
    expect(chartSlug('  p95 latency, by region!  ')).toBe('p95-latency-by-region');
    expect(chartSlug('***')).toBe('chart');
  });

  it('lists six files for a line-like chart and flags dropped annotations', () => {
    const files = exportFiles({ ...SIGNUPS_SPEC, type: 'line' }, 'signups');
    expect(files.map((file) => file.name)).toEqual([
      'signups.svg',
      'signups.dark.svg',
      'signups.png',
      'signups.html',
      'signups.plot.json',
      'signups.mmd',
    ]);
    expect(files[0]!.content).toContain('<svg');
    expect(files[2]!.content).toBeNull();
    expect(files[5]!.warning).toBe('Drops annotations');
  });

  it('skips Mermaid for types it cannot express', () => {
    const files = exportFiles(
      {
        version: '2',
        type: 'treemap',
        title: 'Latency',
        description: 'p95',
        data: [...LATENCY_ROWS],
        encoding: { category: 'region', value: 'p95_ms' },
      },
      'latency',
    );
    expect(files.some((file) => file.kind === 'mermaid')).toBe(false);
  });

  it('writes snippets and alt text', () => {
    expect(webComponentSnippet('signups')).toContain(
      '<plotlume-chart src="charts/signups.plot.json" theme="auto">',
    );
    expect(iframeSnippet('7xk9', 3)).toContain('https://plotlume.com/e/7xk9?v=3');
    expect(iframeSnippet('7xk9', 'latest')).toContain('https://plotlume.com/e/7xk9"');
    const alt = altText(
      'Signups',
      SIGNUPS_FINDINGS.map((finding) => ({ ...finding, status: 'verified' })),
    );
    expect(alt).toBe('Signups. Signups grew 2.8× in 26 weeks, from 412 to 1,168.');
    expect(readmeSnippet('signups', 'A "quoted" title')).toContain(
      'alt="A &quot;quoted&quot; title"',
    );
    expect(formatSize('x'.repeat(3000))).toBe('3 KB');
    expect(formatSize('x')).toBe('1 KB');
  });
});
