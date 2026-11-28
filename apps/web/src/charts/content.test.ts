import { CHART_CATALOG, CHART_TYPES_V2 } from '@plotlume/contracts/chart-catalog';
import { describe, expect, it } from 'vitest';

import { CHART_TYPE_CONTENT, joinWords, useItWhen } from './content';

describe('chart type content', () => {
  it('has a lead and two alternatives of a different type for every chart type', () => {
    for (const type of CHART_TYPES_V2) {
      const content = CHART_TYPE_CONTENT[type];
      expect(content.lead.length).toBeGreaterThan(20);
      expect(content.avoid).toHaveLength(2);
      for (const item of content.avoid) {
        expect(item.type).not.toBe(type);
        expect(CHART_CATALOG[item.type]).toBeTruthy();
      }
    }
  });

  it('builds three use-it-when lines from the catalog', () => {
    expect(useItWhen('slope')).toEqual([
      'Change between two moments per item.',
      'Your data has a label per item and one or more numeric columns.',
      'You plot exactly 2 measures.',
    ]);
    expect(useItWhen('choropleth')[1]).toBe(
      'Your data has region names or codes and a numeric value column.',
    );
    expect(useItWhen('table')[1]).toBe('Your data has any columns at all.');
    expect(useItWhen('multi-line')[2]).toBe('You plot 2 to 6 measures.');
  });

  it('joins words with commas and a final and', () => {
    expect(joinWords(['a'])).toBe('a');
    expect(joinWords(['a', 'b', 'c'])).toBe('a, b and c');
  });
});
