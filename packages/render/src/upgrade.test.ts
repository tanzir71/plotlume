import { chartSpecV1Schema, type ChartSpecV1 } from '@plotlume/contracts/chart-spec';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

import { upgradeSpecV1 } from './upgrade.js';

const data = [
  { month: '2025-01', a: 1, b: 2, label: 'x' },
  { month: '2025-02', a: 3, b: 4, label: 'y' },
];
const base = { version: '1' as const, title: 'T', description: 'D', data };
const v1 = (spec: Record<string, unknown>): ChartSpecV1 =>
  chartSpecV1Schema.parse({ ...base, ...spec });

describe('upgradeSpecV1', () => {
  it('maps every v1 type to a valid v2 spec', () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ type: 'kpi', valueKey: 'a' }, 'kpi'],
      [{ type: 'table' }, 'table'],
      [{ type: 'line', xKey: 'month', series: [{ key: 'a', label: 'A' }] }, 'line'],
      [
        {
          type: 'line',
          xKey: 'month',
          series: [
            { key: 'a', label: 'A' },
            { key: 'b', label: 'B' },
          ],
        },
        'multi-line',
      ],
      [{ type: 'area', xKey: 'month', series: [{ key: 'a', label: 'A' }] }, 'area'],
      [
        {
          type: 'area',
          xKey: 'month',
          series: [
            { key: 'a', label: 'A' },
            { key: 'b', label: 'B' },
          ],
        },
        'stacked-area',
      ],
      [{ type: 'bar', xKey: 'label', series: [{ key: 'a', label: 'A' }] }, 'column'],
      [
        {
          type: 'bar',
          xKey: 'label',
          series: [
            { key: 'a', label: 'A' },
            { key: 'b', label: 'B' },
          ],
        },
        'grouped-column',
      ],
      [
        {
          type: 'stacked-bar',
          xKey: 'label',
          series: [
            { key: 'a', label: 'A', stackId: 's' },
            { key: 'b', label: 'B', stackId: 's' },
          ],
        },
        'stacked-column',
      ],
      [{ type: 'pie', categoryKey: 'label', valueKey: 'a' }, 'pie'],
      [{ type: 'donut', categoryKey: 'label', valueKey: 'a' }, 'donut'],
      [{ type: 'scatter', xKey: 'a', series: [{ key: 'b', label: 'B' }] }, 'scatter'],
    ];
    for (const [input, type] of cases) {
      const upgraded = upgradeSpecV1(v1(input));
      expect(upgraded.type).toBe(type);
      expect(chartSpecV2Schema.safeParse(upgraded).success).toBe(true);
    }
  });

  it('keeps shared options and drops series colors', () => {
    const upgraded = upgradeSpecV1(
      v1({
        type: 'line',
        xKey: 'month',
        series: [{ key: 'a', label: 'A', color: '#ff0000' }],
        legend: { show: false, position: 'top' },
        format: { locale: 'de-DE' },
      }),
    );
    expect(upgraded.encoding).toEqual({ x: 'month', series: [{ key: 'a', label: 'A' }] });
    expect(upgraded.legend).toEqual({ show: false, position: 'top' });
    expect(upgraded.format).toEqual({ locale: 'de-DE' });
    expect(upgraded.title).toBe('T');
  });
});
