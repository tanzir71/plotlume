# T071: Write the studio state model

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T071 (build), phase 11 |
| Depends on | T070 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/model.ts`, `apps/web/src/studio/model.test.ts`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T071`):

1. `pnpm --filter @plotlume/web test src/studio/model.test.ts` -> exit 0, output contains `Tests  8 passed (8)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/model.ts apps/web/src/studio/model.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`studioReducer` holds the studio session (phase, title, version, dataset, spec, findings, mode, credits) and `sampleSession`, `interpretPrompt` and `publishChecks` give the fixture sessions, the preview prompt rules and the checks before publishing.

## Context

Module web-studio. There is no generation backend for the studio yet: sample sessions are fixed data, and `interpretPrompt` only maps simple prompts (bars, KPI, table, area, line, zero) to edits. Everything else is reported as needing the AI generator.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export type ChartTypeV2 = keyof typeof CHART_CATALOG;

export type EncodingChannel = (typeof ENCODING_CHANNELS)[number];
```

```ts
// packages/contracts/src/spec-v2.ts
export const chartSpecV2Schema = …;

export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

```ts
// apps/web/src/design/samples.ts
export const LATENCY_ROWS: readonly ScalarRow[];

export const REVENUE_ROWS: readonly ScalarRow[];

export const SIGNUPS_FINDINGS: readonly SampleFinding[];

/** data/signups.csv: 26 weekly rows, 4 columns (week_of date, signups number, plan text, source text). */
export const SIGNUPS_ROWS: readonly ScalarRow[];

/** The hero and studio chart: area of weekly signups with the launch annotation and the goal line. */
export const SIGNUPS_SPEC: ChartSpecV2;

export type SampleId = (typeof SAMPLE_DATASETS)[number]['id'];
```

```ts
// apps/web/src/studio/fit.ts
/** The current spec redrawn as `type`, keeping title, description and data. Null when the data cannot fill it. */
export function specForType(spec: ChartSpecV2, type: ChartTypeV2): ChartSpecV2 | null;
```

## Current state

- `apps/web/src/studio/model.ts` does not exist yet.
- `apps/web/src/studio/model.test.ts` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/model.ts` with exactly this content:

```ts
import type { ChartTypeV2, EncodingChannel } from '@plotlume/contracts/chart-catalog';
import type { ScalarRow } from '@plotlume/contracts';
import { chartSpecV2Schema, type ChartSpecV2 } from '@plotlume/contracts/spec-v2';

import {
  LATENCY_ROWS,
  REVENUE_ROWS,
  SIGNUPS_FINDINGS,
  SIGNUPS_ROWS,
  SIGNUPS_SPEC,
  type SampleId,
} from '../design/samples';
import { specForType } from './fit';

export type StudioMode = 'flash' | 'pro';
export type StudioPhase = 'empty' | 'generating' | 'ready';

export interface StudioDataset {
  readonly name: string;
  readonly rows: readonly ScalarRow[];
  readonly byteSize: number;
  /** Steps the server ran to shape the rows, shown under "Transform plan". */
  readonly plan: readonly string[];
}

export interface StudioFinding {
  readonly text: string;
  readonly receipt: string;
  readonly status: 'verified' | 'flagged';
  /** For flagged findings: the text with the recomputed number. */
  readonly correction?: string;
}

export interface StudioState {
  readonly phase: StudioPhase;
  readonly title: string;
  readonly version: number;
  readonly saved: boolean;
  readonly dataset: StudioDataset | null;
  readonly spec: ChartSpecV2 | null;
  readonly findings: readonly StudioFinding[];
  readonly mode: StudioMode;
  readonly credits: number;
}

export type StudioAction =
  | { type: 'generate' }
  | {
      type: 'load';
      title: string;
      dataset: StudioDataset;
      spec: ChartSpecV2;
      findings: readonly StudioFinding[];
    }
  | { type: 'setChartType'; chartType: ChartTypeV2 }
  | { type: 'setEncoding'; channel: EncodingChannel; column: string }
  | { type: 'setYMin'; min: 0 | null }
  | { type: 'setLegend'; show: boolean }
  | { type: 'removeAnnotation'; index: number }
  | { type: 'setMode'; mode: StudioMode }
  | { type: 'rename'; title: string }
  | { type: 'acceptCorrection'; index: number }
  | { type: 'removeFinding'; index: number }
  | { type: 'spendCredits'; amount: number }
  | { type: 'reset' };

export const CREDITS_PER_PROMPT: Readonly<Record<StudioMode, number>> = { flash: 1, pro: 4 };

export function initialStudioState(credits: number): StudioState {
  return {
    phase: 'empty',
    title: 'Untitled chart',
    version: 1,
    saved: true,
    dataset: null,
    spec: null,
    findings: [],
    mode: 'flash',
    credits,
  };
}

function edited(state: StudioState, spec: ChartSpecV2): StudioState {
  return { ...state, spec, saved: false };
}

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'generate':
      return { ...state, phase: 'generating' };
    case 'load':
      return {
        ...state,
        phase: 'ready',
        title: action.title,
        version: state.dataset ? state.version + 1 : 1,
        saved: true,
        dataset: action.dataset,
        spec: action.spec,
        findings: action.findings,
      };
    case 'setChartType': {
      if (!state.spec || state.spec.type === action.chartType) return state;
      const next = specForType(state.spec, action.chartType);
      return next ? edited(state, next) : state;
    }
    case 'setEncoding': {
      if (!state.spec) return state;
      const value =
        action.channel === 'series'
          ? [{ key: action.column, label: action.column }]
          : action.column;
      const next = { ...state.spec, encoding: { ...state.spec.encoding, [action.channel]: value } };
      return chartSpecV2Schema.safeParse(next).success ? edited(state, next) : state;
    }
    case 'setYMin': {
      if (!state.spec) return state;
      const { y: _y, ...rest } = state.spec.axis ?? {};
      const axis =
        action.min === null ? rest : { ...rest, y: { ...state.spec.axis?.y, min: action.min } };
      return edited(state, { ...state.spec, axis });
    }
    case 'setLegend':
      return state.spec
        ? edited(state, {
            ...state.spec,
            legend: { position: state.spec.legend?.position ?? 'top', show: action.show },
          })
        : state;
    case 'removeAnnotation': {
      if (!state.spec?.annotations) return state;
      const annotations = state.spec.annotations.filter((_, index) => index !== action.index);
      const { annotations: _old, ...rest } = state.spec;
      return edited(state, annotations.length > 0 ? { ...rest, annotations } : rest);
    }
    case 'setMode':
      return { ...state, mode: action.mode };
    case 'rename':
      return action.title.trim() ? { ...state, title: action.title.trim(), saved: false } : state;
    case 'acceptCorrection':
      return {
        ...state,
        findings: state.findings.map((finding, index) =>
          index === action.index && finding.correction
            ? { text: finding.correction, receipt: finding.receipt, status: 'verified' }
            : finding,
        ),
      };
    case 'removeFinding':
      return { ...state, findings: state.findings.filter((_, index) => index !== action.index) };
    case 'spendCredits':
      return { ...state, credits: Math.max(0, state.credits - action.amount) };
    case 'reset':
      return initialStudioState(state.credits);
  }
}

export function byteSize(rows: readonly ScalarRow[]): number {
  return new TextEncoder().encode(JSON.stringify(rows)).length;
}

/** A finished fixture session for each sample dataset, as the generator would return it. */
export function sampleSession(id: SampleId): Extract<StudioAction, { type: 'load' }> {
  if (id === 'signups') {
    return {
      type: 'load',
      title: 'Weekly signups',
      dataset: {
        name: 'signups.csv',
        rows: SIGNUPS_ROWS,
        byteSize: 1_229,
        plan: ['Group by week_of, weekly', 'Sum signups', 'Sort by week_of, oldest first'],
      },
      spec: SIGNUPS_SPEC,
      findings: SIGNUPS_FINDINGS.map((finding) => ({ ...finding, status: 'verified' })),
    };
  }
  if (id === 'latency') {
    return {
      type: 'load',
      title: 'API latency by region',
      dataset: {
        name: 'latency.csv',
        rows: LATENCY_ROWS,
        byteSize: byteSize(LATENCY_ROWS),
        plan: ['Keep region and p95_ms', 'Sort by p95_ms, slowest first'],
      },
      spec: {
        version: '2',
        type: 'bar',
        title: 'af-south is the slowest region at 344 ms p95',
        description: 'p95 latency in milliseconds, last 7 days',
        data: [...LATENCY_ROWS],
        encoding: { category: 'region', value: 'p95_ms' },
        highlight: ['af-south'],
        options: { sort: 'desc' },
      },
      findings: [
        {
          text: 'af-south is the slowest region at 344 ms.',
          receipt: 'row 5 · p95_ms · recomputed',
          status: 'verified',
        },
        {
          text: 'af-south is nearly 3× slower than us-east.',
          receipt: 'rows 1, 5 · p95_ms · recomputed',
          status: 'verified',
        },
      ],
    };
  }
  return {
    type: 'load',
    title: 'Revenue by month',
    dataset: {
      name: 'revenue.csv',
      rows: REVENUE_ROWS,
      byteSize: byteSize(REVENUE_ROWS),
      plan: ['Sort by month, oldest first'],
    },
    spec: {
      version: '2',
      type: 'line',
      title: 'Monthly revenue tripled since January 2024',
      description: 'Revenue in thousands of dollars, Jan 2024 – Dec 2026',
      data: [...REVENUE_ROWS],
      encoding: { x: 'month', series: [{ key: 'revenue', label: 'Revenue' }] },
      axis: { y: { min: 0 } },
    },
    findings: [
      {
        text: 'Revenue grew from 40 to 151 over 36 months.',
        receipt: 'rows 1, 36 · revenue · recomputed',
        status: 'verified',
      },
      {
        text: 'Every fourth month ran above trend.',
        receipt: 'rows 4, 8 … 36 · revenue · recomputed',
        status: 'flagged',
        correction: 'Every fourth month ran 6 above trend.',
      },
    ],
  };
}

/** Rules the fixture engine applies to a prompt. Returns null when the prompt needs the live generator. */
export function interpretPrompt(prompt: string): StudioAction | null {
  const text = prompt.toLowerCase();
  if (/\bkpi\b/.test(text)) return { type: 'setChartType', chartType: 'kpi-sparkline' };
  if (/\bbars?\b|\bcolumns?\b/.test(text)) return { type: 'setChartType', chartType: 'column' };
  if (/\btable\b/.test(text)) return { type: 'setChartType', chartType: 'table' };
  if (/\barea\b/.test(text)) return { type: 'setChartType', chartType: 'area' };
  if (/\bline\b/.test(text)) return { type: 'setChartType', chartType: 'line' };
  if (/\bzero\b/.test(text)) return { type: 'setYMin', min: 0 };
  return null;
}

export const PROMPT_SUGGESTIONS = [
  'Show as bars',
  'Add last year',
  'Exclude the launch spike',
  'Make it a KPI',
] as const;

export interface PublishCheck {
  readonly tone: 'positive' | 'warning' | 'muted';
  readonly text: string;
}

function numericValues(spec: ChartSpecV2): number[] {
  const keys = [
    ...(spec.encoding.series?.map((series) => series.key) ?? []),
    ...(spec.encoding.y ? [spec.encoding.y] : []),
    ...(spec.encoding.value ? [spec.encoding.value] : []),
  ];
  return spec.data.flatMap((row) =>
    keys.map((key) => row[key]).filter((value): value is number => typeof value === 'number'),
  );
}

/** The "Checks before publishing" list: axis baseline, finding status and references outside the data. */
export function publishChecks(
  spec: ChartSpecV2,
  findings: readonly StudioFinding[],
): PublishCheck[] {
  const checks: PublishCheck[] = [];
  if (spec.axis?.y?.min === 0) checks.push({ tone: 'positive', text: 'Y axis starts at zero' });
  else if (spec.encoding.series || spec.encoding.y)
    checks.push({ tone: 'muted', text: 'Y axis is fitted to the data' });
  const flagged = findings.filter((finding) => finding.status === 'flagged').length;
  if (findings.length > 0) {
    checks.push(
      flagged === 0
        ? { tone: 'positive', text: 'All findings recomputed from rows' }
        : {
            tone: 'warning',
            text: `${flagged} finding${flagged === 1 ? '' : 's'} didn’t match your data`,
          },
    );
  }
  const values = numericValues(spec);
  const max = values.length > 0 ? Math.max(...values) : null;
  for (const reference of spec.references ?? []) {
    if (reference.axis === 'y' && max !== null && reference.value > max) {
      checks.push({
        tone: 'warning',
        text: `${reference.label} isn’t in your data. It’s shown as a reference you added.`,
      });
    }
  }
  return checks;
}
```

2. Create `apps/web/src/studio/model.test.ts` with exactly this content:

```ts
import { describe, expect, it } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import {
  initialStudioState,
  interpretPrompt,
  publishChecks,
  sampleSession,
  studioReducer,
  type StudioState,
} from './model';

function ready(): StudioState {
  return studioReducer(initialStudioState(842), sampleSession('signups'));
}

describe('studio model', () => {
  it('starts empty and loads a sample session', () => {
    const empty = initialStudioState(842);
    expect(empty.phase).toBe('empty');
    expect(studioReducer(empty, { type: 'generate' }).phase).toBe('generating');
    const state = ready();
    expect(state.phase).toBe('ready');
    expect(state.title).toBe('Weekly signups');
    expect(state.spec).toBe(SIGNUPS_SPEC);
    expect(state.findings).toHaveLength(3);
    expect(state.saved).toBe(true);
  });

  it('switches chart type and marks the chart unsaved', () => {
    const next = studioReducer(ready(), { type: 'setChartType', chartType: 'column' });
    expect(next.spec?.type).toBe('column');
    expect(next.saved).toBe(false);
    expect(
      studioReducer(ready(), { type: 'setChartType', chartType: 'choropleth' }).spec?.type,
    ).toBe('area');
  });

  it('edits the y axis, legend and annotations', () => {
    expect(studioReducer(ready(), { type: 'setYMin', min: null }).spec?.axis?.y).toBeUndefined();
    expect(studioReducer(ready(), { type: 'setLegend', show: false }).spec?.legend).toEqual({
      position: 'top',
      show: false,
    });
    expect(
      studioReducer(ready(), { type: 'removeAnnotation', index: 0 }).spec?.annotations,
    ).toBeUndefined();
  });

  it('resolves a flagged finding and spends credits', () => {
    let state = studioReducer(initialStudioState(3), sampleSession('revenue'));
    expect(state.findings[1]?.status).toBe('flagged');
    state = studioReducer(state, { type: 'acceptCorrection', index: 1 });
    expect(state.findings[1]).toEqual({
      text: 'Every fourth month ran 6 above trend.',
      receipt: 'rows 4, 8 … 36 · revenue · recomputed',
      status: 'verified',
    });
    expect(studioReducer(state, { type: 'removeFinding', index: 0 }).findings).toHaveLength(1);
    expect(studioReducer(state, { type: 'spendCredits', amount: 4 }).credits).toBe(0);
  });

  it('turns simple prompts into edits and leaves the rest to the generator', () => {
    expect(interpretPrompt('Show as bars')).toEqual({ type: 'setChartType', chartType: 'column' });
    expect(interpretPrompt('Make it a KPI')).toEqual({
      type: 'setChartType',
      chartType: 'kpi-sparkline',
    });
    expect(interpretPrompt('start the axis at zero')).toEqual({ type: 'setYMin', min: 0 });
    expect(interpretPrompt('Add last year')).toBeNull();
  });

  it('renames only to non-empty titles', () => {
    expect(studioReducer(ready(), { type: 'rename', title: '  Signups  ' }).title).toBe('Signups');
    expect(studioReducer(ready(), { type: 'rename', title: ' ' }).title).toBe('Weekly signups');
  });

  it('maps a column to a channel only when the spec stays valid', () => {
    const state = studioReducer(ready(), { type: 'setChartType', chartType: 'column' });
    expect(
      studioReducer(state, { type: 'setEncoding', channel: 'category', column: 'week_of' }).spec
        ?.encoding.category,
    ).toBe('week_of');
    expect(
      studioReducer(state, { type: 'setEncoding', channel: 'value', column: 'week_of' }).spec,
    ).toBe(state.spec);
  });

  it('lists the checks before publishing', () => {
    const state = ready();
    expect(publishChecks(state.spec!, state.findings)).toEqual([
      { tone: 'positive', text: 'Y axis starts at zero' },
      { tone: 'positive', text: 'All findings recomputed from rows' },
      {
        tone: 'warning',
        text: 'Goal 1,200 isn’t in your data. It’s shown as a reference you added.',
      },
    ]);
    const revenue = studioReducer(initialStudioState(5), sampleSession('revenue'));
    expect(publishChecks(revenue.spec!, revenue.findings)[1]).toEqual({
      tone: 'warning',
      text: '1 finding didn’t match your data',
    });
  });
});
```

3. Run `pnpm exec prettier --write apps/web/src/studio/model.ts apps/web/src/studio/model.test.ts`.

## Acceptance criteria

- WHEN the behaviour in "starts empty and loads a sample session" is exercised THE SYSTEM SHALL do what that test asserts. (test: "starts empty and loads a sample session")
- WHEN the behaviour in "switches chart type and marks the chart unsaved" is exercised THE SYSTEM SHALL do what that test asserts. (test: "switches chart type and marks the chart unsaved")
- WHEN the behaviour in "edits the y axis, legend and annotations" is exercised THE SYSTEM SHALL do what that test asserts. (test: "edits the y axis, legend and annotations")
- WHEN the behaviour in "resolves a flagged finding and spends credits" is exercised THE SYSTEM SHALL do what that test asserts. (test: "resolves a flagged finding and spends credits")
- WHEN the behaviour in "turns simple prompts into edits and leaves the rest to the generator" is exercised THE SYSTEM SHALL do what that test asserts. (test: "turns simple prompts into edits and leaves the rest to the generator")
- WHEN the behaviour in "renames only to non-empty titles" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renames only to non-empty titles")
- WHEN the behaviour in "maps a column to a channel only when the spec stays valid" is exercised THE SYSTEM SHALL do what that test asserts. (test: "maps a column to a channel only when the spec stays valid")
- WHEN the behaviour in "lists the checks before publishing" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists the checks before publishing")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T071`.
The last line must be `GATE PASS T071`. On `GATE FAIL T071 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T071` prints `GATE PASS T071`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T071: Write the studio state model
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
