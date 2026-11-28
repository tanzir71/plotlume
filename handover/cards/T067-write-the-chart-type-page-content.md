# T067: Write the chart type page content

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T067 (build), phase 10 |
| Depends on | C9 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R15 |

**Create:** `apps/web/src/charts/content.ts`, `apps/web/src/charts/content.test.ts`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T067`):

1. `pnpm --filter @plotlume/web test src/charts/content.test.ts` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/charts/content.ts apps/web/src/charts/content.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Every one of the 46 chart types has a lead sentence and two "pick something else" pointers, and `useItWhen` builds three "Use it when" lines from the catalog.

## Context

Module web-charts. `CHANNEL_NEEDS` and `joinWords` are also used by the studio type browser (T077).

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;

export type ChartTypeV2 = keyof typeof CHART_CATALOG;

export type EncodingChannel = (typeof ENCODING_CHANNELS)[number];
```

## Current state

- `apps/web/src/charts/content.ts` does not exist yet.
- `apps/web/src/charts/content.test.ts` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/charts/content.ts` with exactly this content:

```ts
import {
  CHART_CATALOG,
  type ChartTypeV2,
  type EncodingChannel,
} from '@plotlume/contracts/chart-catalog';

/** What a column must hold for each encoding channel, in words shown on type pages and in the studio. */
export const CHANNEL_NEEDS: Readonly<Record<EncodingChannel, string>> = {
  x: 'an x column (dates or ordered values)',
  y: 'a numeric y column',
  series: 'one or more numeric columns',
  category: 'a category column',
  value: 'a numeric value column',
  label: 'a label per item',
  color: 'a column to colour by',
  size: 'a numeric size column',
  group: 'a group column',
  start: 'a start date',
  end: 'an end date',
  source: 'a source column',
  target: 'a target column',
  goal: 'a numeric goal column',
  region: 'region names or codes',
  date: 'a date column',
};

export interface AvoidItem {
  readonly text: string;
  readonly type: ChartTypeV2;
}

export interface ChartTypeContent {
  readonly lead: string;
  readonly avoid: readonly [AvoidItem, AvoidItem];
}

const c = (lead: string, a: [string, ChartTypeV2], b: [string, ChartTypeV2]): ChartTypeContent => ({
  lead,
  avoid: [
    { text: a[0], type: a[1] },
    { text: b[0], type: b[1] },
  ],
});

/** Page copy per chart type: a lead sentence and two "pick something else" pointers. */
export const CHART_TYPE_CONTENT: Readonly<Record<ChartTypeV2, ChartTypeContent>> = {
  line: c(
    'Show how one measure rises and falls over time, with launches and goals marked on it.',
    ['You compare several measures. Try a multi-line chart', 'multi-line'],
    ['You care about the total volume. Try an area chart', 'area'],
  ),
  'multi-line': c(
    'Compare up to six measures over the same period on one shared scale.',
    ['The measures add up to a total. Try a stacked area', 'stacked-area'],
    ['You have many groups. Try small multiples', 'small-multiples'],
  ),
  area: c(
    'Show one measure over time with weight on the volume underneath the line.',
    ['You compare several measures. Try a multi-line chart', 'multi-line'],
    ['Exact values matter more than shape. Try a line chart', 'line'],
  ),
  'stacked-area': c(
    'Show how parts of a total change over time, and how the total moves with them.',
    ['You need each part’s own trend. Try a multi-line chart', 'multi-line'],
    ['You have one moment, not a period. Try a stacked column', 'stacked-column'],
  ),
  'step-line': c(
    'Show values that hold and then jump, like prices, plans or headcount.',
    ['Values change smoothly. Try a line chart', 'line'],
    ['You compare categories, not time. Try a column chart', 'column'],
  ),
  slope: c(
    'Show how each item changed between two moments, and which ones moved against the trend.',
    ['You have more than two time points. Try a bump chart', 'bump'],
    ['You need exact differences. Try a dumbbell', 'dumbbell'],
  ),
  bump: c(
    'Show how the ranking of items changes from period to period.',
    ['Values matter more than rank. Try a multi-line chart', 'multi-line'],
    ['You have only two periods. Try a slope chart', 'slope'],
  ),
  'small-multiples': c(
    'Repeat the same small chart for every group so trends can be compared without clutter.',
    ['You have six groups or fewer. Try a multi-line chart', 'multi-line'],
    ['You compare one moment per group. Try a bar chart', 'bar'],
  ),
  'column-line': c(
    'Show a total as columns and a rate as a line on its own axis.',
    ['Both measures share a unit. Try a grouped column', 'grouped-column'],
    ['You only need the trend. Try a multi-line chart', 'multi-line'],
  ),
  column: c(
    'Compare a handful of categories with bars that start at zero.',
    ['You have more than ten categories. Try a bar chart', 'bar'],
    ['Categories are parts of a whole. Try a donut', 'donut'],
  ),
  bar: c(
    'Rank many categories with labels that stay readable.',
    ['You have a few categories over time. Try a column chart', 'column'],
    ['You want a lighter look. Try a lollipop', 'lollipop'],
  ),
  'grouped-column': c(
    'Compare two to six measures side by side within each category.',
    ['The measures add up. Try a stacked column', 'stacked-column'],
    ['You compare two values per item. Try a dumbbell', 'dumbbell'],
  ),
  'stacked-column': c(
    'Show each category’s total and the parts that make it up.',
    ['Only the shares matter. Try a 100% stacked bar', 'stacked-bar-100'],
    ['You compare the parts directly. Try a grouped column', 'grouped-column'],
  ),
  'stacked-bar-100': c(
    'Compare the mix of parts across categories when totals differ.',
    ['Totals matter too. Try a stacked column', 'stacked-column'],
    ['You have one whole. Try a donut', 'donut'],
  ),
  'diverging-bar': c(
    'Show gains and losses, or agreement and disagreement, around zero.',
    ['All values are positive. Try a bar chart', 'bar'],
    ['You show how a total builds up. Try a waterfall', 'waterfall'],
  ),
  'dot-plot': c(
    'Place one to three values per item on a shared scale without heavy bars.',
    ['You compare exactly two values. Try a dumbbell', 'dumbbell'],
    ['Values start at zero. Try a bar chart', 'bar'],
  ),
  lollipop: c(
    'Rank categories with a thin stem and a dot, lighter than a bar chart.',
    ['You need exact comparisons. Try a bar chart', 'bar'],
    ['You show two values per item. Try a dumbbell', 'dumbbell'],
  ),
  dumbbell: c(
    'Show the gap between two values per item, like before and after.',
    ['Time order matters. Try a slope chart', 'slope'],
    ['You have one value per item. Try a lollipop', 'lollipop'],
  ),
  pie: c(
    'Show how up to six parts share a whole.',
    ['You have more than six parts. Try a treemap', 'treemap'],
    ['You compare shares across groups. Try a 100% stacked bar', 'stacked-bar-100'],
  ),
  donut: c(
    'Show parts of a whole with the total in the middle.',
    ['You have many parts. Try a treemap', 'treemap'],
    ['Exact values matter. Try a bar chart', 'bar'],
  ),
  treemap: c(
    'Show many parts of a whole as nested rectangles sized by value.',
    ['You have two levels. Try a sunburst', 'sunburst'],
    ['You have six parts or fewer. Try a donut', 'donut'],
  ),
  waffle: c(
    'Show shares as 100 squares, easy to read as percentages.',
    ['You have many parts. Try a treemap', 'treemap'],
    ['You compare shares across groups. Try a 100% stacked bar', 'stacked-bar-100'],
  ),
  sunburst: c(
    'Show a whole split into groups and the parts inside each group.',
    ['You have one level. Try a treemap', 'treemap'],
    ['You show flows between stages. Try a sankey', 'sankey'],
  ),
  histogram: c(
    'Show how values spread across ranges and where most of them fall.',
    ['You compare groups. Try a box plot', 'box-plot'],
    ['Every value matters. Try a beeswarm', 'beeswarm'],
  ),
  'box-plot': c(
    'Compare the median, spread and outliers of several groups.',
    ['Readers need the shape. Try a violin', 'violin'],
    ['You have one group. Try a histogram', 'histogram'],
  ),
  beeswarm: c(
    'Show every value as a dot so clusters and outliers stay visible.',
    ['You have thousands of values. Try a histogram', 'histogram'],
    ['You compare groups. Try a box plot', 'box-plot'],
  ),
  ridgeline: c(
    'Stack many distributions to compare their shapes at a glance.',
    ['You have three groups or fewer. Try a violin', 'violin'],
    ['You need medians and outliers. Try a box plot', 'box-plot'],
  ),
  violin: c(
    'Show the full shape of each group’s distribution.',
    ['Readers expect a summary. Try a box plot', 'box-plot'],
    ['You have many groups. Try a ridgeline', 'ridgeline'],
  ),
  scatter: c(
    'Show how two measures relate across many items.',
    ['You want the trend called out. Try a scatter with trend', 'scatter-trend'],
    ['A third measure matters. Try a bubble chart', 'bubble'],
  ),
  bubble: c(
    'Show two measures plus a third as circle size.',
    ['Size adds nothing. Try a scatter', 'scatter'],
    ['You show totals by place. Try a symbol map', 'symbol-map'],
  ),
  'connected-scatter': c(
    'Show two measures moving together over time, one point per period.',
    ['Time is the main story. Try a multi-line chart', 'multi-line'],
    ['Order does not matter. Try a scatter', 'scatter'],
  ),
  heatmap: c(
    'Show a value across two categories as a grid of shaded cells.',
    ['One category is a date. Try a calendar heatmap', 'calendar-heatmap'],
    ['You need exact values. Try a table', 'table'],
  ),
  'scatter-trend': c(
    'Show a relationship between two measures and the line that fits it.',
    ['The relationship is not linear. Try a scatter', 'scatter'],
    ['You track one pair over time. Try a connected scatter', 'connected-scatter'],
  ),
  sankey: c(
    'Show how quantities flow from one stage to the next.',
    ['Stages are a single path. Try a funnel', 'funnel'],
    ['You show parts of a total. Try a treemap', 'treemap'],
  ),
  waterfall: c(
    'Show how a starting value is built up or worn down step by step.',
    ['Steps are not additive. Try a diverging bar', 'diverging-bar'],
    ['You show drop-off. Try a funnel', 'funnel'],
  ),
  funnel: c(
    'Show how many items make it through each stage of a process.',
    ['Items split between paths. Try a sankey', 'sankey'],
    ['Stages are not ordered. Try a bar chart', 'bar'],
  ),
  gantt: c(
    'Show tasks or phases as bars on a timeline.',
    ['You show values, not durations. Try a line chart', 'line'],
    ['You show daily activity. Try a calendar heatmap', 'calendar-heatmap'],
  ),
  choropleth: c(
    'Shade each region by a rate or share on a real map.',
    ['Small regions matter as much as big ones. Try a tile grid map', 'tile-grid-map'],
    ['You show totals, not rates. Try a symbol map', 'symbol-map'],
  ),
  'symbol-map': c(
    'Show totals per region as circles sized by value.',
    ['You show rates. Try a choropleth', 'choropleth'],
    ['Places do not matter. Try a bar chart', 'bar'],
  ),
  'tile-grid-map': c(
    'Give every US state the same square, so Rhode Island reads as clearly as Texas.',
    ['True shapes matter. Try a choropleth', 'choropleth'],
    ['You need a ranking. Try a bar chart', 'bar'],
  ),
  'hex-map': c(
    'Show US states as equal hexagons that keep a rough geography.',
    ['True shapes matter. Try a choropleth', 'choropleth'],
    ['You prefer squares. Try a tile grid map', 'tile-grid-map'],
  ),
  kpi: c(
    'Show one headline number with its label and change.',
    ['The trend matters. Try a KPI with sparkline', 'kpi-sparkline'],
    ['You track progress to a goal. Try a bullet chart', 'bullet'],
  ),
  'kpi-sparkline': c(
    'Show a headline number with a small trend line under it.',
    ['The trend is the story. Try a line chart', 'line'],
    ['Only the number matters. Try a KPI', 'kpi'],
  ),
  bullet: c(
    'Show progress toward a goal for several measures in little space.',
    ['You have one measure. Try a KPI', 'kpi'],
    ['There is no goal. Try a bar chart', 'bar'],
  ),
  table: c(
    'Show exact values in rows, with optional inline bars.',
    ['Readers need the pattern. Try a bar chart', 'bar'],
    ['You show a value across two categories. Try a heatmap', 'heatmap'],
  ),
  'calendar-heatmap': c(
    'Show daily activity across weeks and months as shaded days.',
    ['You show a trend. Try a line chart', 'line'],
    ['Days are not the unit. Try a heatmap', 'heatmap'],
  ),
};

/** The three "Use it when" lines on a type page: the use case, the columns it needs, and series counts. */
export function useItWhen(type: ChartTypeV2): string[] {
  const info = CHART_CATALOG[type];
  const needs = info.required.map((channel) => CHANNEL_NEEDS[channel]);
  const lines = [`${info.useWhen}.`];
  lines.push(
    needs.length > 0 ? `Your data has ${joinWords(needs)}.` : 'Your data has any columns at all.',
  );
  if (info.series) {
    lines.push(
      info.series.min === info.series.max
        ? `You plot exactly ${info.series.min} measure${info.series.min === 1 ? '' : 's'}.`
        : `You plot ${info.series.min} to ${info.series.max} measures.`,
    );
  } else {
    lines.push('Labels stay short, so every mark can be named.');
  }
  return lines;
}

export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
```

2. Create `apps/web/src/charts/content.test.ts` with exactly this content:

```ts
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
```

3. Run `pnpm exec prettier --write apps/web/src/charts/content.ts apps/web/src/charts/content.test.ts`.

## Acceptance criteria

- WHEN the behaviour in "has a lead and two alternatives of a different type for every chart type" is exercised THE SYSTEM SHALL do what that test asserts. (test: "has a lead and two alternatives of a different type for every chart type")
- WHEN the behaviour in "builds three use-it-when lines from the catalog" is exercised THE SYSTEM SHALL do what that test asserts. (test: "builds three use-it-when lines from the catalog")
- WHEN the behaviour in "joins words with commas and a final and" is exercised THE SYSTEM SHALL do what that test asserts. (test: "joins words with commas and a final and")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T067`.
The last line must be `GATE PASS T067`. On `GATE FAIL T067 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T067` prints `GATE PASS T067`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T067: Write the chart type page content
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
