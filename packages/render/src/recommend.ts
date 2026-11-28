import type { ScalarRow } from '@plotlume/contracts';
import type { ChartRecommendation, RecommendCharts } from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

import {
  cell,
  distinctLabels,
  getGeography,
  isDateColumn,
  isNumberColumn,
  matchRegion,
  numbers,
} from './kernel/index.js';

/**
 * Rule-based chart suggestions, most fitting first. Column roles: date columns, numeric columns and
 * text columns (everything else). Every suggestion is checked against chartSpecV2Schema.
 */
export const recommendCharts: RecommendCharts = (
  rows: readonly ScalarRow[],
  limit = 5,
): ChartRecommendation[] => {
  const columns: string[] = [];
  for (const row of rows)
    for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  const values = (key: string) => rows.map((row) => cell(row, key));
  const dates = columns.filter((key) => isDateColumn(values(key)));
  const nums = columns.filter((key) => !dates.includes(key) && isNumberColumn(values(key)));
  const texts = columns.filter((key) => !dates.includes(key) && !nums.includes(key));
  const series = (keys: readonly string[]) => keys.slice(0, 6).map((key) => ({ key, label: key }));
  const out: ChartRecommendation[] = [];
  const add = (
    type: ChartRecommendation['type'],
    encoding: ChartRecommendation['encoding'],
    reason: string,
  ): void => {
    if (out.some((item) => item.type === type)) return;
    const spec = {
      version: '2',
      type,
      title: 'Preview',
      description: 'Preview',
      data: rows,
      encoding,
    };
    if (chartSpecV2Schema.safeParse(spec).success) out.push({ type, encoding, reason });
  };
  const date = dates[0];
  const text = texts[0];
  const first = nums[0];
  if (date !== undefined && first !== undefined) {
    if (nums.length >= 2)
      add(
        'multi-line',
        { x: date, series: series(nums) },
        `${nums.slice(0, 6).join(', ')} over time`,
      );
    if (nums.length >= 2)
      add(
        'stacked-area',
        { x: date, series: series(nums) },
        `How ${nums.slice(0, 6).join(', ')} add up over time`,
      );
    add('line', { x: date, series: series([first]) }, `${first} over time`);
    add('area', { x: date, series: series([first]) }, `Volume of ${first} over time`);
  }
  if (text !== undefined && first !== undefined) {
    const regions = rows.filter(
      (row) => matchRegion(getGeography('us-states'), cell(row, text)) !== undefined,
    ).length;
    if (rows.length > 0 && regions / rows.length >= 0.8) {
      add('choropleth', { region: text, value: first }, `${first} by state`);
      add('tile-grid-map', { region: text, value: first }, `${first} by state at equal size`);
    }
    if (nums.length >= 2)
      add(
        'grouped-column',
        { category: text, series: series(nums) },
        `Compare ${nums.slice(0, 6).join(', ')} by ${text}`,
      );
    if (nums.length === 2)
      add(
        'dumbbell',
        { label: text, series: series(nums) },
        `Gap between ${nums[0]} and ${nums[1]} by ${text}`,
      );
    const all = numbers(rows, first);
    if (all.some((value) => value < 0))
      add('diverging-bar', { category: text, value: first }, `Gains and losses in ${first}`);
    if (distinctLabels(rows, text).length > 6)
      add('bar', { category: text, value: first }, `${first} ranked by ${text}`);
    add('column', { category: text, value: first }, `${first} by ${text}`);
    if (rows.length <= 6 && all.every((value) => value >= 0))
      add('donut', { category: text, value: first }, `Share of ${first} by ${text}`);
    if (rows.length >= 5 && all.every((value) => value >= 0))
      add('treemap', { category: text, value: first }, `Share of ${first} across ${text}`);
  }
  if (date === undefined && nums.length >= 2) {
    if (nums.length >= 3)
      add(
        'bubble',
        { x: nums[0]!, y: nums[1]!, size: nums[2]! },
        `${nums[0]} against ${nums[1]}, sized by ${nums[2]}`,
      );
    add('scatter', { x: nums[0]!, y: nums[1]! }, `${nums[0]} against ${nums[1]}`);
  }
  if (first !== undefined && rows.length === 1) add('kpi', { value: first }, `Headline ${first}`);
  if (first !== undefined && rows.length >= 10) {
    add('histogram', { value: first }, `How ${first} is spread`);
    if (rows.length <= 300) add('beeswarm', { value: first }, `Every ${first} value`);
  }
  add('table', {}, 'Exact values');
  return out.slice(0, Math.max(1, limit));
};
