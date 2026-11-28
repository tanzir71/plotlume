# T070: Match chart types to a dataset

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T070 (build), phase 11 |
| Depends on | C10 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/fit.ts`, `apps/web/src/studio/fit.test.ts`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T070`):

1. `pnpm --filter @plotlume/web test src/studio/fit.test.ts` -> exit 0, output contains `Tests  4 passed (4)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/fit.ts apps/web/src/studio/fit.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`profileColumns`, `encodingFor`, `specForType`, `fitAllTypes` and `recommendedTypes` tell the studio which of the 46 types the current data can draw and redraw the chart as another type.

## Context

Module web-studio. A type fits when an encoding can be built from the column profile and `renderChart` accepts the result. Recommendations come from `recommendCharts`.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;

/** All 46 type ids in catalog order (family order, then display order). */
export const CHART_TYPES_V2 = Object.keys(CHART_CATALOG) as ChartTypeV2[];

export type ChartTypeV2 = keyof typeof CHART_CATALOG;

export type EncodingChannel = (typeof ENCODING_CHANNELS)[number];
```

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;

export type EncodingV2 = z.infer<typeof encodingV2Schema>;
```

```ts
// packages/contracts/src/render-api.ts
/** `recommendCharts`: ranked chart suggestions for a dataset; every suggestion forms a valid v2 spec. */
export type RecommendCharts = (rows: readonly ScalarRow[], limit?: number) => ChartRecommendation[];

/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;
```

## Current state

- `apps/web/src/studio/fit.ts` does not exist yet.
- `apps/web/src/studio/fit.test.ts` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/fit.ts` with exactly this content:

```ts
import {
  CHART_CATALOG,
  CHART_TYPES_V2,
  type ChartTypeV2,
  type EncodingChannel,
} from '@plotlume/contracts/chart-catalog';
import type { ScalarRow } from '@plotlume/contracts';
import type { ChartSpecV2, EncodingV2 } from '@plotlume/contracts/spec-v2';
import { recommendCharts, renderChart } from '@plotlume/render';

export type ColumnKind = 'date' | 'number' | 'region' | 'text';

export interface ColumnProfile {
  readonly name: string;
  readonly kind: ColumnKind;
}

const DATE_PATTERN = /^\d{4}-\d{2}(-\d{2})?$/;
const US_STATE_CODES = new Set(
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(
    ' ',
  ),
);

/** Classifies each column from its non-empty values: all numbers, all ISO dates, all US state codes, or text. */
export function profileColumns(rows: readonly ScalarRow[]): ColumnProfile[] {
  const names = Object.keys(rows[0] ?? {});
  return names.map((name) => {
    const values = rows
      .map((row) => row[name])
      .filter((value) => value !== null && value !== undefined && value !== '');
    const kind: ColumnKind =
      values.length > 0 && values.every((value) => typeof value === 'number')
        ? 'number'
        : values.length > 0 &&
            values.every((value) => typeof value === 'string' && DATE_PATTERN.test(value))
          ? 'date'
          : values.length > 0 &&
              values.every((value) => typeof value === 'string' && US_STATE_CODES.has(value))
            ? 'region'
            : 'text';
    return { name, kind };
  });
}

function pick(
  columns: readonly ColumnProfile[],
  kinds: readonly ColumnKind[],
  used: Set<string>,
): string | undefined {
  for (const kind of kinds) {
    const column = columns.find(
      (candidate) => candidate.kind === kind && !used.has(candidate.name),
    );
    if (column) {
      used.add(column.name);
      return column.name;
    }
  }
  return undefined;
}

/** Columns tried for each channel, in order of preference. */
const CHANNEL_KINDS: Readonly<Record<Exclude<EncodingChannel, 'series'>, readonly ColumnKind[]>> = {
  x: ['date', 'number'],
  y: ['number'],
  category: ['text', 'region', 'date'],
  value: ['number'],
  label: ['text', 'region', 'date'],
  color: ['text'],
  size: ['number'],
  group: ['text', 'region'],
  start: ['date'],
  end: ['date'],
  source: ['text'],
  target: ['text'],
  goal: ['number'],
  region: ['region'],
  date: ['date'],
};

/** Builds an encoding for `type` from the column profile, or null when a required channel has no column. */
export function encodingFor(
  type: ChartTypeV2,
  columns: readonly ColumnProfile[],
): EncodingV2 | null {
  const info = CHART_CATALOG[type];
  const used = new Set<string>();
  const encoding: Record<string, unknown> = {};
  // Channels that need a number go first so x, label and category do not take the only numeric column.
  const ordered = [...info.required].sort(
    (a, b) => Number(info.numeric.includes(b)) - Number(info.numeric.includes(a)),
  );
  for (const channel of ordered) {
    if (channel === 'series') {
      const numbers = columns.filter(
        (column) => column.kind === 'number' && !used.has(column.name),
      );
      const max = info.series?.max ?? 6;
      const min = info.series?.min ?? 1;
      if (numbers.length < min) return null;
      const chosen = numbers.slice(0, max);
      chosen.forEach((column) => used.add(column.name));
      encoding['series'] = chosen.map((column) => ({ key: column.name, label: column.name }));
      continue;
    }
    const column = pick(columns, CHANNEL_KINDS[channel], used);
    if (!column) return null;
    encoding[channel] = column;
  }
  return encoding as EncodingV2;
}

/** Types whose `x` channel is a time or ordered axis, so annotations and y references still make sense. */
const KEEPS_NOTES = new Set<ChartTypeV2>([
  'line',
  'area',
  'step-line',
  'multi-line',
  'stacked-area',
  'column-line',
]);

/** The current spec redrawn as `type`, keeping title, description and data. Null when the data cannot fill it. */
export function specForType(spec: ChartSpecV2, type: ChartTypeV2): ChartSpecV2 | null {
  const recommended = recommendCharts(spec.data, CHART_TYPES_V2.length).find(
    (item) => item.type === type,
  );
  const encoding = recommended?.encoding ?? encodingFor(type, profileColumns(spec.data));
  if (!encoding) return null;
  const next: ChartSpecV2 = {
    version: '2',
    type,
    title: spec.title,
    description: spec.description,
    data: spec.data,
    encoding,
    ...(spec.axis ? { axis: spec.axis } : {}),
    ...(spec.theme ? { theme: spec.theme } : {}),
    ...(spec.legend ? { legend: spec.legend } : {}),
    ...(KEEPS_NOTES.has(type) && spec.annotations ? { annotations: spec.annotations } : {}),
    ...(KEEPS_NOTES.has(type) && spec.references ? { references: spec.references } : {}),
  };
  try {
    renderChart(next, { width: 320, height: 200 });
    return next;
  } catch {
    return null;
  }
}

export interface TypeFit {
  readonly type: ChartTypeV2;
  readonly fits: boolean;
}

/** Every chart type with whether the spec's data can draw it. Recommended types come first, in rank order. */
export function fitAllTypes(spec: ChartSpecV2): TypeFit[] {
  return CHART_TYPES_V2.map((type) => ({
    type,
    fits: type === spec.type || specForType(spec, type) !== null,
  }));
}

/** Up to `limit` recommended types for the data, best first, always including the current type. */
export function recommendedTypes(spec: ChartSpecV2, limit = 3): ChartTypeV2[] {
  const ranked = recommendCharts(spec.data, CHART_TYPES_V2.length).map((item) => item.type);
  const unique = [spec.type, ...ranked.filter((type) => type !== spec.type)];
  return unique.slice(0, limit);
}
```

2. Create `apps/web/src/studio/fit.test.ts` with exactly this content:

```ts
import { renderChart } from '@plotlume/render';
import { describe, expect, it } from 'vitest';

import { LATENCY_ROWS, SIGNUPS_ROWS, SIGNUPS_SPEC, STATE_ROWS } from '../design/samples';
import { encodingFor, fitAllTypes, profileColumns, recommendedTypes, specForType } from './fit';

describe('studio fit', () => {
  it('profiles dates, numbers, regions and text', () => {
    expect(profileColumns(SIGNUPS_ROWS).map((column) => column.kind)).toEqual([
      'date',
      'number',
      'text',
      'text',
    ]);
    expect(profileColumns(STATE_ROWS).map((column) => column.kind)).toEqual(['region', 'number']);
  });

  it('builds encodings from the profile and refuses types the data cannot fill', () => {
    const columns = profileColumns(LATENCY_ROWS);
    expect(encodingFor('bar', columns)).toEqual({ category: 'region', value: 'p95_ms' });
    expect(encodingFor('scatter', columns)).toBeNull();
    expect(encodingFor('choropleth', profileColumns(STATE_ROWS))).toEqual({
      region: 'state',
      value: 'rate',
    });
  });

  it('redraws the signups chart as a column chart and drops time notes', () => {
    const next = specForType(SIGNUPS_SPEC, 'column');
    expect(next?.type).toBe('column');
    expect(next?.annotations).toBeUndefined();
    expect(next?.title).toBe(SIGNUPS_SPEC.title);
    expect(() => renderChart(next)).not.toThrow();
    expect(specForType(SIGNUPS_SPEC, 'line')?.annotations).toEqual(SIGNUPS_SPEC.annotations);
    expect(specForType(SIGNUPS_SPEC, 'choropleth')).toBeNull();
  });

  it('marks which of the 46 types fit and ranks recommendations', () => {
    const fits = fitAllTypes(SIGNUPS_SPEC);
    expect(fits).toHaveLength(46);
    expect(fits.find((fit) => fit.type === 'area')?.fits).toBe(true);
    expect(fits.find((fit) => fit.type === 'tile-grid-map')?.fits).toBe(false);
    expect(fits.filter((fit) => fit.fits).length).toBeGreaterThan(10);
    expect(recommendedTypes(SIGNUPS_SPEC)).toEqual(['area', 'line', 'histogram']);
  });
});
```

3. Run `pnpm exec prettier --write apps/web/src/studio/fit.ts apps/web/src/studio/fit.test.ts`.

## Acceptance criteria

- WHEN the behaviour in "profiles dates, numbers, regions and text" is exercised THE SYSTEM SHALL do what that test asserts. (test: "profiles dates, numbers, regions and text")
- WHEN the behaviour in "builds encodings from the profile and refuses types the data cannot fill" is exercised THE SYSTEM SHALL do what that test asserts. (test: "builds encodings from the profile and refuses types the data cannot fill")
- WHEN the behaviour in "redraws the signups chart as a column chart and drops time notes" is exercised THE SYSTEM SHALL do what that test asserts. (test: "redraws the signups chart as a column chart and drops time notes")
- WHEN the behaviour in "marks which of the 46 types fit and ranks recommendations" is exercised THE SYSTEM SHALL do what that test asserts. (test: "marks which of the 46 types fit and ranks recommendations")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T070`.
The last line must be `GATE PASS T070`. On `GATE FAIL T070 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T070` prints `GATE PASS T070`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T070: Match chart types to a dataset
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
