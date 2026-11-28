import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toMermaid } from './mermaid.js';

describe('toMermaid', () => {
  it('writes an xychart for column charts', () => {
    expect(toMermaid(FIXTURES_V2.column.spec)).toBe(
      'xychart-beta\n  title "Visits by channel"\n  x-axis ["Search", "Direct", "Social", "Email", "Referral"]\n  bar [48, 31, 22, 14, 9]\n',
    );
  });

  it('writes one line per series and a horizontal chart for bars', () => {
    const lines = toMermaid(FIXTURES_V2['multi-line'].spec)!;
    expect(lines.match(/^ {2}line \[/gm)).toHaveLength(3);
    expect(toMermaid(FIXTURES_V2.bar.spec)!.startsWith('xychart-beta horizontal\n')).toBe(true);
  });

  it('writes pie charts and returns null for unsupported types', () => {
    expect(toMermaid(FIXTURES_V2.pie.spec)).toBe(
      'pie title Traffic by device\n  "Mobile" : 61\n  "Desktop" : 31\n  "Tablet" : 6\n  "Other" : 2\n',
    );
    expect(toMermaid(FIXTURES_V2.sankey.spec)).toBeNull();
    expect(() => toMermaid({})).toThrow(RenderError);
  });
});
