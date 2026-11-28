import type { ScalarRow } from '@plotlume/contracts';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';

/**
 * Sample data and fixture records shared by the landing page, the studio, the library and the
 * distribution pages. Planner-owned: every number here is consistent with the findings text.
 */

const DAY = 86_400_000;
const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const SIGNUPS = [
  412, 438, 455, 470, 466, 497, 521, 540, 535, 568, 597, 618, 640, 1084, 902, 860, 875, 896, 921,
  950, 975, 1004, 1036, 1071, 1123, 1168,
];
const PLANS = ['Free', 'Free', 'Pro', 'Free', 'Team', 'Free'];
const SOURCES = ['Google', 'Newsletter', 'Direct', 'Google', 'Referral', 'Direct'];

/** data/signups.csv: 26 weekly rows, 4 columns (week_of date, signups number, plan text, source text). */
export const SIGNUPS_ROWS: readonly ScalarRow[] = SIGNUPS.map((signups, i) => ({
  week_of: isoDay(Date.UTC(2026, 0, 5) + i * 7 * DAY),
  signups,
  plan: PLANS[i % PLANS.length] ?? 'Free',
  source: SOURCES[i % SOURCES.length] ?? 'Direct',
}));

export const SIGNUPS_FILE = {
  name: 'signups.csv',
  path: 'data/signups.csv',
  rows: 26,
  columns: 4,
  size: '1.2 KB',
} as const;

export const SIGNUPS_TITLE = 'Weekly signups crossed 1,100 after the v2 launch';

/** The hero and studio chart: area of weekly signups with the launch annotation and the goal line. */
export const SIGNUPS_SPEC: ChartSpecV2 = {
  version: '2',
  type: 'area',
  title: SIGNUPS_TITLE,
  description: 'Jan 5 – Jun 29, 2026 · 26 rows from data/signups.csv',
  data: SIGNUPS_ROWS.map((row) => ({
    week_of: row['week_of'] ?? null,
    signups: row['signups'] ?? null,
  })),
  encoding: { x: 'week_of', series: [{ key: 'signups', label: 'Signups' }] },
  annotations: [{ x: '2026-04-06', label: 'v2 launch · 1,084' }],
  references: [{ axis: 'y', value: 1200, label: 'Goal 1,200' }],
  axis: { y: { min: 0 } },
};

export interface SampleFinding {
  readonly text: string;
  readonly receipt: string;
}

export const SIGNUPS_FINDINGS: readonly SampleFinding[] = [
  {
    text: 'Signups grew 2.8× in 26 weeks, from 412 to 1,168.',
    receipt: 'rows 1, 26 · signups · recomputed',
  },
  {
    text: 'Launch week hit 1,084, up 69% on the week before.',
    receipt: 'rows 13, 14 · signups · recomputed',
  },
  {
    text: 'The latest week is 32 short of the 1,200 goal.',
    receipt: 'row 26 · goal 1,200 · recomputed',
  },
];

export const SIGNUPS_ALT_TEXT =
  'Line chart of weekly signups, Jan–Jun 2026. Rises from 412 to 1,168, with a spike to 1,084 at the v2 launch in April.';

const STATE_RATES: Readonly<Record<string, number>> = {
  CA: 92,
  WA: 88,
  CO: 84,
  MA: 81,
  NY: 79,
  OR: 74,
  UT: 72,
  TX: 70,
  VA: 66,
  MN: 63,
  IL: 61,
  NJ: 58,
  MD: 57,
  GA: 55,
  NC: 53,
  AZ: 51,
  FL: 49,
  PA: 47,
  CT: 46,
  DC: 86,
  NH: 44,
  VT: 42,
  RI: 41,
  DE: 40,
  MI: 38,
  WI: 37,
  OH: 35,
  IN: 33,
  MO: 32,
  TN: 31,
  NV: 45,
  ID: 36,
  MT: 24,
  WY: 19,
  ND: 22,
  SD: 18,
  NE: 29,
  KS: 27,
  OK: 21,
  NM: 28,
  AR: 16,
  LA: 20,
  MS: 9,
  AL: 17,
  SC: 30,
  KY: 23,
  WV: 11,
  IA: 26,
  ME: 34,
  AK: 25,
  HI: 39,
};

/** signups_by_state.csv: signups per 100,000 residents for the 50 states and DC. */
export const STATE_ROWS: readonly ScalarRow[] = Object.entries(STATE_RATES).map(
  ([state, rate]) => ({ state, rate }),
);

export const STATE_SPEC: ChartSpecV2 = {
  version: '2',
  type: 'tile-grid-map',
  title: 'Signups per 100,000 residents, by state',
  description: 'Jan–Jun 2026 · tile grid map',
  data: [...STATE_ROWS],
  encoding: { region: 'state', value: 'rate' },
};

/** Sample datasets offered on the studio's first run. */
export const SAMPLE_DATASETS = [
  {
    id: 'signups',
    name: 'Weekly signups',
    detail: '26 rows · launch spike',
    prompt: 'Weekly signups, annotate the v2 launch',
  },
  {
    id: 'latency',
    name: 'API latency by region',
    detail: '5 rows · one outlier',
    prompt: 'p95 latency by region, highlight the worst',
  },
  {
    id: 'revenue',
    name: 'Revenue by plan',
    detail: '36 rows · monthly',
    prompt: 'Monthly revenue by plan',
  },
] as const;

export type SampleId = (typeof SAMPLE_DATASETS)[number]['id'];

export const LATENCY_ROWS: readonly ScalarRow[] = [
  { region: 'us-east', p95_ms: 118 },
  { region: 'eu-west', p95_ms: 142 },
  { region: 'ap-south', p95_ms: 205 },
  { region: 'sa-east', p95_ms: 231 },
  { region: 'af-south', p95_ms: 344 },
];

export const REVENUE_ROWS: readonly ScalarRow[] = Array.from({ length: 36 }, (_, i) => ({
  month: `${2024 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`,
  revenue: 40 + i * 3 + (i % 4 === 3 ? 6 : 0),
}));

export function sampleRows(id: SampleId): readonly ScalarRow[] {
  return id === 'signups' ? SIGNUPS_ROWS : id === 'latency' ? LATENCY_ROWS : REVENUE_ROWS;
}

export type ChartSource = 'Studio' | 'Action' | 'API' | 'Agent';
export type ChartAccess = 'Unlisted' | 'Public' | 'Private' | 'Draft';

export interface LibraryChart {
  readonly id: string;
  readonly title: string;
  readonly origin: string;
  readonly source: ChartSource;
  readonly version: number;
  readonly access: ChartAccess;
  /** Verified and total findings; null for drafts. */
  readonly findings: { readonly verified: number; readonly total: number } | null;
  readonly updated: string;
  readonly thumbnail: 'line' | 'bar';
}

export const LIBRARY_CHARTS: readonly LibraryChart[] = [
  {
    id: '7xk9',
    title: 'Weekly signups',
    origin: 'acme/signups.csv',
    source: 'Studio',
    version: 3,
    access: 'Unlisted',
    findings: { verified: 3, total: 3 },
    updated: '2 min ago',
    thumbnail: 'line',
  },
  {
    id: 'p95r',
    title: 'p95 latency by region',
    origin: 'acme/metrics · data/latency.csv',
    source: 'Action',
    version: 14,
    access: 'Public',
    findings: { verified: 2, total: 2 },
    updated: 'Mon 06:00',
    thumbnail: 'bar',
  },
  {
    id: 'rvpl',
    title: 'Revenue by plan',
    origin: 'POST /v1/charts',
    source: 'API',
    version: 1,
    access: 'Private',
    findings: { verified: 3, total: 3 },
    updated: 'Yesterday',
    thumbnail: 'line',
  },
  {
    id: 'chrn',
    title: 'Churn by signup cohort',
    origin: 'Claude · MCP',
    source: 'Agent',
    version: 2,
    access: 'Private',
    findings: { verified: 2, total: 3 },
    updated: 'Nov 24',
    thumbnail: 'bar',
  },
  {
    id: 'dctr',
    title: 'Docs traffic',
    origin: 'acme/docs · data/traffic.csv',
    source: 'Action',
    version: 31,
    access: 'Public',
    findings: { verified: 2, total: 2 },
    updated: 'Nov 24',
    thumbnail: 'line',
  },
  {
    id: 'bldt',
    title: 'Build times by runner',
    origin: 'acme/ci.csv',
    source: 'Studio',
    version: 1,
    access: 'Draft',
    findings: null,
    updated: 'Nov 20',
    thumbnail: 'bar',
  },
];

export interface ActionRun {
  readonly when: string;
  readonly trigger: 'schedule' | 'push' | 'manual';
  readonly credits: number;
  readonly status: 'ok' | 'failed';
  readonly summary: string;
}

export const ACTION_REPO = 'acme/metrics';

export const ACTION_RUNS: readonly ActionRun[] = [
  {
    when: 'Today 06:00',
    trigger: 'schedule',
    credits: 2,
    status: 'ok',
    summary: '1 regenerated · 2 cache hits',
  },
  {
    when: 'Yesterday 17:42',
    trigger: 'push',
    credits: 0,
    status: 'ok',
    summary: '0 regenerated · 3 cache hits',
  },
  {
    when: 'Nov 24 09:10',
    trigger: 'push',
    credits: 0,
    status: 'failed',
    summary: 'data/revenue.csv: column “mrr” missing',
  },
  { when: 'Nov 24 06:00', trigger: 'schedule', credits: 7, status: 'ok', summary: '3 regenerated' },
];

export const ACTION_MONTH = { runs: 14, cacheHits: 9, credits: 22 } as const;

export interface AgentTool {
  readonly name: string;
  readonly description: string;
  readonly enabledByDefault: boolean;
}

export const AGENT_TOOLS: readonly AgentTool[] = [
  {
    name: 'create_chart',
    description: 'New charts from data and a prompt',
    enabledByDefault: true,
  },
  {
    name: 'edit_chart',
    description: 'Change an existing chart in plain words',
    enabledByDefault: true,
  },
  { name: 'export_chart', description: 'SVG, PNG, HTML, spec or Mermaid', enabledByDefault: true },
  {
    name: 'get_chart',
    description: 'Read a chart, its versions and receipts',
    enabledByDefault: true,
  },
  {
    name: 'publish_chart',
    description: 'Make a chart unlisted or public',
    enabledByDefault: false,
  },
  {
    name: 'delete_chart',
    description: 'Remove a chart and scrub its data',
    enabledByDefault: false,
  },
];

export const AGENT_ACTIVITY = [
  { client: 'Claude', action: 'create_chart · Churn by signup cohort', when: '2h' },
  { client: 'Cursor', action: 'export_chart · Weekly signups · svg', when: 'Yesterday' },
  { client: 'Claude', action: 'edit_chart · Revenue by plan · “use bars”', when: 'Nov 24' },
] as const;

/** Credit packs sold today (prepaid, no subscription). */
export const CREDIT_PACKS = [
  { name: 'Starter', credits: '1,000 credits', price: '$9' },
  { name: 'Growth', credits: '4,000 credits', price: '$29' },
  { name: 'Scale', credits: '12,000 credits', price: '$79' },
] as const;

/** Fixture account balance shown in fixture preview mode. */
export const FIXTURE_CREDITS = { left: 842, granted: 1000 } as const;
