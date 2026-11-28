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
