import type { ChartTypeV2, MarkKind } from './chart-catalog.js';
import type { ScalarRow } from './scalar.js';
import type { ChartSpecV2, EncodingV2 } from './spec-v2.js';

/**
 * One reference spec per chart type, with the exact number of each mark kind a correct renderer
 * emits for it (default options). Used by renderer tests, the gallery and the embed demo.
 */
export interface ChartFixtureV2 {
  readonly type: ChartTypeV2;
  readonly spec: ChartSpecV2;
  readonly marks: Readonly<Partial<Record<MarkKind, number>>>;
}

type Extra = Omit<
  Partial<ChartSpecV2>,
  'version' | 'type' | 'title' | 'description' | 'data' | 'encoding'
>;

function fixture(
  type: ChartTypeV2,
  title: string,
  description: string,
  data: ScalarRow[],
  encoding: EncodingV2,
  marks: Partial<Record<MarkKind, number>>,
  extra: Extra = {},
): ChartFixtureV2 {
  return {
    type,
    spec: { version: '2', type, title, description, data, encoding, ...extra } as ChartSpecV2,
    marks,
  };
}

const MONTHS = [
  '2025-01',
  '2025-02',
  '2025-03',
  '2025-04',
  '2025-05',
  '2025-06',
  '2025-07',
  '2025-08',
];
const monthly = (columns: Record<string, number[]>): ScalarRow[] =>
  MONTHS.map((month, i) => {
    const row: ScalarRow = { month };
    for (const [key, values] of Object.entries(columns)) row[key] = values[i] ?? null;
    return row;
  });
const rows = (keys: string[], values: (string | number)[][]): ScalarRow[] =>
  values.map((cells) => Object.fromEntries(keys.map((key, i) => [key, cells[i] ?? null])));
const grouped = (
  groupKey: string,
  valueKey: string,
  groups: Record<string, number[]>,
): ScalarRow[] =>
  Object.entries(groups).flatMap(([group, values]) =>
    values.map((value) => ({ [groupKey]: group, [valueKey]: value })),
  );

const DAY_MS = 86_400_000;
const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const FIXTURES_V2: Readonly<Record<ChartTypeV2, ChartFixtureV2>> = {
  line: fixture(
    'line',
    'Monthly revenue',
    'Revenue in thousands of dollars, January to August 2025.',
    monthly({ revenue: [42, 45, 51, 49, 58, 63, 61, 70] }),
    { x: 'month', series: [{ key: 'revenue', label: 'Revenue' }] },
    { line: 1 },
    { annotations: [{ x: '2025-05', label: 'Price change' }], source: 'Plotlume sample data' },
  ),
  'multi-line': fixture(
    'multi-line',
    'Sessions by channel',
    'Weekly average sessions per channel.',
    monthly({
      web: [120, 132, 128, 140, 151, 149, 160, 171],
      app: [80, 86, 95, 99, 104, 118, 121, 130],
      retail: [60, 58, 61, 57, 55, 54, 56, 52],
    }),
    {
      x: 'month',
      series: [
        { key: 'web', label: 'Web' },
        { key: 'app', label: 'App' },
        { key: 'retail', label: 'Retail' },
      ],
    },
    { line: 3 },
  ),
  area: fixture(
    'area',
    'Active subscribers',
    'Subscribers at month end, thousands.',
    monthly({ subscribers: [12, 14, 15, 17, 18, 21, 23, 26] }),
    { x: 'month', series: [{ key: 'subscribers', label: 'Subscribers' }] },
    { area: 1, line: 1 },
  ),
  'stacked-area': fixture(
    'stacked-area',
    'Energy mix',
    'Generation by source, terawatt hours.',
    monthly({
      solar: [8, 10, 13, 16, 19, 21, 20, 17],
      wind: [22, 21, 19, 17, 16, 15, 16, 19],
      gas: [40, 38, 36, 35, 36, 38, 39, 37],
    }),
    {
      x: 'month',
      series: [
        { key: 'solar', label: 'Solar' },
        { key: 'wind', label: 'Wind' },
        { key: 'gas', label: 'Gas' },
      ],
    },
    { area: 3 },
  ),
  'step-line': fixture(
    'step-line',
    'Policy rate',
    'Central bank policy rate, percent.',
    monthly({ rate: [5.25, 5.25, 5, 5, 4.75, 4.75, 4.5, 4.5] }),
    { x: 'month', series: [{ key: 'rate', label: 'Policy rate' }] },
    { line: 1 },
  ),
  slope: fixture(
    'slope',
    'Broadband access, 2015 to 2025',
    'Share of households with broadband, percent.',
    rows(
      ['country', 'y2015', 'y2025'],
      [
        ['Chile', 48, 81],
        ['Kenya', 12, 44],
        ['Poland', 64, 89],
        ['Vietnam', 35, 76],
        ['Peru', 22, 58],
      ],
    ),
    {
      label: 'country',
      series: [
        { key: 'y2015', label: '2015' },
        { key: 'y2025', label: '2025' },
      ],
    },
    { line: 5, dot: 10 },
  ),
  bump: fixture(
    'bump',
    'League standings',
    'Final rank per season, 1 is first.',
    rows(
      ['season', 'lions', 'hawks', 'otters', 'foxes'],
      [
        ['2020', 1, 2, 3, 4],
        ['2021', 2, 1, 4, 3],
        ['2022', 2, 3, 1, 4],
        ['2023', 1, 3, 2, 4],
        ['2024', 3, 1, 2, 4],
        ['2025', 4, 1, 2, 3],
      ],
    ),
    {
      x: 'season',
      series: [
        { key: 'lions', label: 'Lions' },
        { key: 'hawks', label: 'Hawks' },
        { key: 'otters', label: 'Otters' },
        { key: 'foxes', label: 'Foxes' },
      ],
    },
    { line: 4, dot: 24 },
  ),
  'small-multiples': fixture(
    'small-multiples',
    'Sales by region',
    'Monthly sales per region, thousands.',
    ['North', 'South', 'East', 'West'].flatMap((region, r) =>
      MONTHS.slice(0, 6).map((month, i) => ({ region, month, sales: 20 + r * 6 + i * (r + 1) })),
    ),
    { x: 'month', y: 'sales', group: 'region' },
    { line: 4 },
  ),
  'column-line': fixture(
    'column-line',
    'Orders and conversion',
    'Orders per month with conversion rate.',
    monthly({
      orders: [320, 340, 310, 390, 420, 460, 455, 480],
      conversion: [2.1, 2.3, 2.0, 2.6, 2.8, 3.0, 2.9, 3.1],
    }),
    {
      x: 'month',
      series: [
        { key: 'orders', label: 'Orders' },
        { key: 'conversion', label: 'Conversion %' },
      ],
    },
    { bar: 8, line: 1 },
  ),
  column: fixture(
    'column',
    'Visits by channel',
    'Visits in March 2025, thousands.',
    rows(
      ['channel', 'visits'],
      [
        ['Search', 48],
        ['Direct', 31],
        ['Social', 22],
        ['Email', 14],
        ['Referral', 9],
      ],
    ),
    { category: 'channel', value: 'visits' },
    { bar: 5 },
    { options: { showValues: true } },
  ),
  bar: fixture(
    'bar',
    'Customer satisfaction',
    'Score out of 100 by country.',
    rows(
      ['country', 'score'],
      [
        ['Norway', 82],
        ['Japan', 78],
        ['Canada', 76],
        ['Brazil', 71],
        ['India', 69],
        ['Spain', 67],
        ['Mexico', 64],
        ['Egypt', 59],
      ],
    ),
    { category: 'country', value: 'score' },
    { bar: 8 },
    { options: { sort: 'desc' }, highlight: ['Canada'] },
  ),
  'grouped-column': fixture(
    'grouped-column',
    'Revenue by quarter',
    'Revenue in millions, 2024 against 2025.',
    rows(
      ['quarter', 'y2024', 'y2025'],
      [
        ['Q1', 12, 14],
        ['Q2', 13, 16],
        ['Q3', 15, 15],
        ['Q4', 18, 21],
      ],
    ),
    {
      category: 'quarter',
      series: [
        { key: 'y2024', label: '2024' },
        { key: 'y2025', label: '2025' },
      ],
    },
    { bar: 8 },
  ),
  'stacked-column': fixture(
    'stacked-column',
    'Tickets by priority',
    'Support tickets opened per quarter.',
    rows(
      ['quarter', 'low', 'medium', 'high'],
      [
        ['Q1', 120, 80, 30],
        ['Q2', 110, 95, 42],
        ['Q3', 130, 70, 25],
        ['Q4', 140, 88, 36],
      ],
    ),
    {
      category: 'quarter',
      series: [
        { key: 'low', label: 'Low' },
        { key: 'medium', label: 'Medium' },
        { key: 'high', label: 'High' },
      ],
    },
    { bar: 12 },
  ),
  'stacked-bar-100': fixture(
    'stacked-bar-100',
    'Device share by region',
    'Share of sessions by device.',
    rows(
      ['region', 'mobile', 'desktop', 'tablet'],
      [
        ['Europe', 58, 35, 7],
        ['Asia', 71, 22, 7],
        ['Americas', 52, 40, 8],
        ['Africa', 80, 16, 4],
      ],
    ),
    {
      category: 'region',
      series: [
        { key: 'mobile', label: 'Mobile' },
        { key: 'desktop', label: 'Desktop' },
        { key: 'tablet', label: 'Tablet' },
      ],
    },
    { bar: 12 },
  ),
  'diverging-bar': fixture(
    'diverging-bar',
    'Change in employment',
    'Change since last year, thousands of jobs.',
    rows(
      ['sector', 'change'],
      [
        ['Health', 42],
        ['Tech', 18],
        ['Retail', -12],
        ['Energy', 7],
        ['Finance', -5],
        ['Travel', 25],
        ['Media', -9],
      ],
    ),
    { category: 'sector', value: 'change' },
    { bar: 7 },
  ),
  'dot-plot': fixture(
    'dot-plot',
    'Median commute',
    'Minutes per trip by city.',
    rows(
      ['city', 'car', 'transit'],
      [
        ['Austin', 26, 44],
        ['Boston', 31, 38],
        ['Denver', 25, 41],
        ['Miami', 29, 47],
        ['Seattle', 28, 35],
        ['Tampa', 27, 50],
      ],
    ),
    {
      label: 'city',
      series: [
        { key: 'car', label: 'Car' },
        { key: 'transit', label: 'Transit' },
      ],
    },
    { dot: 12 },
  ),
  lollipop: fixture(
    'lollipop',
    'Top features used',
    'Weekly active users per feature, thousands.',
    rows(
      ['feature', 'users'],
      [
        ['Search', 54],
        ['Export', 41],
        ['Share', 37],
        ['Comments', 28],
        ['Templates', 22],
        ['Alerts', 15],
        ['API', 9],
      ],
    ),
    { label: 'feature', value: 'users' },
    { stem: 7, dot: 7 },
  ),
  dumbbell: fixture(
    'dumbbell',
    'Wait times before and after',
    'Average minutes to first response.',
    rows(
      ['team', 'before', 'after'],
      [
        ['Billing', 42, 18],
        ['Sales', 25, 14],
        ['Support', 61, 22],
        ['Onboarding', 33, 20],
        ['Returns', 48, 31],
        ['Partners', 29, 26],
      ],
    ),
    {
      label: 'team',
      series: [
        { key: 'before', label: 'Before' },
        { key: 'after', label: 'After' },
      ],
    },
    { stem: 6, dot: 12 },
  ),
  pie: fixture(
    'pie',
    'Traffic by device',
    'Share of sessions, March 2025.',
    rows(
      ['device', 'share'],
      [
        ['Mobile', 61],
        ['Desktop', 31],
        ['Tablet', 6],
        ['Other', 2],
      ],
    ),
    { category: 'device', value: 'share' },
    { slice: 4 },
  ),
  donut: fixture(
    'donut',
    'Budget allocation',
    'Share of the 2025 budget.',
    rows(
      ['area', 'amount'],
      [
        ['Product', 38],
        ['Sales', 24],
        ['Marketing', 18],
        ['Operations', 12],
        ['Research', 8],
      ],
    ),
    { category: 'area', value: 'amount' },
    { slice: 5 },
  ),
  treemap: fixture(
    'treemap',
    'App storage by type',
    'Gigabytes used by file type.',
    rows(
      ['type', 'gb'],
      [
        ['Video', 48],
        ['Photos', 31],
        ['Backups', 22],
        ['Music', 12],
        ['Docs', 8],
        ['Mail', 5],
        ['Apps', 4],
        ['Other', 2],
      ],
    ),
    { category: 'type', value: 'gb' },
    { cell: 8 },
  ),
  waffle: fixture(
    'waffle',
    'How people commute',
    'Share of workers by mode.',
    rows(
      ['mode', 'share'],
      [
        ['Car', 64],
        ['Transit', 21],
        ['Walk or bike', 15],
      ],
    ),
    { category: 'mode', value: 'share' },
    { cell: 100 },
  ),
  sunburst: fixture(
    'sunburst',
    'Revenue by product line',
    'Annual revenue in millions.',
    rows(
      ['line', 'product', 'revenue'],
      [
        ['Hardware', 'Laptops', 40],
        ['Hardware', 'Phones', 32],
        ['Hardware', 'Displays', 12],
        ['Software', 'Suite', 28],
        ['Software', 'Cloud', 24],
        ['Services', 'Support', 18],
        ['Services', 'Training', 9],
        ['Services', 'Consulting', 7],
      ],
    ),
    { group: 'line', category: 'product', value: 'revenue' },
    { arc: 11 },
  ),
  histogram: fixture(
    'histogram',
    'Delivery times',
    'Minutes from order to door, 40 orders.',
    [
      18, 22, 25, 27, 28, 29, 30, 31, 31, 32, 33, 33, 34, 35, 35, 36, 36, 37, 38, 38, 39, 40, 40,
      41, 42, 43, 44, 45, 46, 47, 48, 50, 52, 54, 55, 57, 60, 63, 67, 72,
    ].map((minutes) => ({ minutes })),
    { value: 'minutes' },
    { bar: 8 },
    { options: { bins: 8 } },
  ),
  'box-plot': fixture(
    'box-plot',
    'Weekly hours by team',
    'Hours worked per person.',
    grouped('team', 'hours', {
      Design: [34, 36, 38, 39, 40, 40, 41, 42, 44, 47],
      Engineering: [36, 38, 40, 41, 42, 43, 44, 45, 48, 52],
      Sales: [30, 33, 37, 38, 40, 42, 45, 46, 50, 55],
    }),
    { category: 'team', value: 'hours' },
    { box: 3 },
  ),
  beeswarm: fixture(
    'beeswarm',
    'Exam scores',
    'Score per student, out of 100.',
    [
      52, 58, 61, 63, 64, 66, 67, 68, 69, 70, 71, 71, 72, 73, 74, 74, 75, 76, 77, 78, 79, 80, 81,
      83, 84, 86, 88, 90, 93, 97,
    ].map((score) => ({ score })),
    { value: 'score' },
    { dot: 30 },
  ),
  ridgeline: fixture(
    'ridgeline',
    'Daily temperature by month',
    'Daily highs, degrees Celsius.',
    grouped('month', 'temp', {
      Jan: [2, 3, 4, 4, 5, 5, 6, 6, 7, 8, 8, 9],
      Apr: [10, 11, 12, 13, 13, 14, 15, 15, 16, 17, 18, 19],
      Jul: [22, 23, 24, 25, 25, 26, 26, 27, 28, 29, 30, 31],
      Oct: [11, 12, 13, 13, 14, 15, 15, 16, 17, 17, 18, 20],
    }),
    { category: 'month', value: 'temp' },
    { area: 4 },
  ),
  violin: fixture(
    'violin',
    'Order value by plan',
    'Order value in dollars.',
    grouped('plan', 'value', {
      Free: [8, 9, 10, 11, 12, 12, 13, 14, 15, 17, 19, 22],
      Pro: [25, 28, 30, 31, 33, 34, 35, 36, 38, 40, 44, 49],
      Team: [60, 64, 66, 70, 72, 75, 77, 80, 84, 88, 95, 104],
    }),
    { category: 'plan', value: 'value' },
    { area: 3 },
  ),
  scatter: fixture(
    'scatter',
    'Income and life expectancy',
    'GDP per person against life expectancy.',
    rows(
      ['country', 'gdp', 'life'],
      [
        ['A', 2.1, 61],
        ['B', 3.4, 64],
        ['C', 5.2, 67],
        ['D', 7.8, 70],
        ['E', 9.1, 71],
        ['F', 12.5, 74],
        ['G', 15.2, 75],
        ['H', 18.7, 77],
        ['I', 22.4, 78],
        ['J', 26.1, 79],
        ['K', 30.5, 80],
        ['L', 34.2, 81],
        ['M', 39.8, 81],
        ['N', 44.1, 82],
        ['O', 48.6, 82],
        ['P', 52.3, 83],
        ['Q', 4.4, 69],
        ['R', 11.2, 70],
        ['S', 20.3, 74],
        ['T', 36.9, 79],
      ],
    ),
    { x: 'gdp', y: 'life', label: 'country' },
    { dot: 20 },
  ),
  bubble: fixture(
    'bubble',
    'Markets by size',
    'Growth against margin, sized by revenue.',
    rows(
      ['market', 'growth', 'margin', 'revenue'],
      [
        ['US', 4, 18, 120],
        ['DE', 2, 14, 60],
        ['JP', 1, 12, 55],
        ['IN', 11, 9, 40],
        ['BR', 7, 11, 30],
        ['UK', 3, 15, 45],
        ['FR', 2, 13, 38],
        ['MX', 6, 10, 22],
        ['KR', 5, 16, 28],
        ['NG', 9, 7, 12],
      ],
    ),
    { x: 'growth', y: 'margin', size: 'revenue', label: 'market' },
    { dot: 10 },
  ),
  'connected-scatter': fixture(
    'connected-scatter',
    'Unemployment and inflation',
    'Annual averages, percent.',
    rows(
      ['year', 'unemployment', 'inflation'],
      [
        ['2018', 3.9, 2.4],
        ['2019', 3.7, 1.8],
        ['2020', 8.1, 1.2],
        ['2021', 5.4, 4.7],
        ['2022', 3.6, 8.0],
        ['2023', 3.6, 4.1],
        ['2024', 4.0, 2.9],
        ['2025', 4.2, 2.7],
      ],
    ),
    { x: 'unemployment', y: 'inflation', label: 'year' },
    { line: 1, dot: 8 },
  ),
  heatmap: fixture(
    'heatmap',
    'Visits by day and hour',
    'Average visits per hour slot.',
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].flatMap((day, d) =>
      ['9am', '11am', '1pm', '3pm'].map((hour, h) => ({
        day,
        hour,
        visits: 20 + ((d * 7 + h * 5) % 23),
      })),
    ),
    { x: 'day', y: 'hour', value: 'visits' },
    { cell: 20 },
  ),
  'scatter-trend': fixture(
    'scatter-trend',
    'Ad spend and sign-ups',
    'Weekly spend in thousands against sign-ups.',
    rows(
      ['week', 'spend', 'signups'],
      [
        ['W1', 2, 31],
        ['W2', 3, 38],
        ['W3', 4, 40],
        ['W4', 5, 49],
        ['W5', 6, 50],
        ['W6', 7, 58],
        ['W7', 8, 57],
        ['W8', 9, 66],
        ['W9', 10, 70],
        ['W10', 11, 69],
        ['W11', 12, 78],
        ['W12', 13, 80],
        ['W13', 14, 88],
        ['W14', 15, 87],
        ['W15', 16, 95],
        ['W16', 17, 99],
      ],
    ),
    { x: 'spend', y: 'signups', label: 'week' },
    { dot: 16, trend: 1 },
  ),
  sankey: fixture(
    'sankey',
    'Signup funnel flows',
    'Visitors moving through the funnel, thousands.',
    rows(
      ['from', 'to', 'amount'],
      [
        ['Visitors', 'Signup', 60],
        ['Visitors', 'Bounce', 40],
        ['Signup', 'Trial', 35],
        ['Signup', 'Churn', 25],
        ['Trial', 'Paid', 20],
        ['Trial', 'Churn', 15],
      ],
    ),
    { source: 'from', target: 'to', value: 'amount' },
    { link: 6, node: 6 },
  ),
  waterfall: fixture(
    'waterfall',
    'Profit bridge',
    'From opening revenue to profit, millions.',
    rows(
      ['step', 'amount'],
      [
        ['Revenue', 120],
        ['Services', 20],
        ['Returns', -12],
        ['Costs', -58],
        ['Tax', -14],
        ['Other', 6],
      ],
    ),
    { category: 'step', value: 'amount' },
    { bar: 6 },
    { options: { showValues: true } },
  ),
  funnel: fixture(
    'funnel',
    'Checkout funnel',
    'Sessions reaching each step.',
    rows(
      ['stage', 'sessions'],
      [
        ['Product page', 10000],
        ['Cart', 4200],
        ['Checkout', 2600],
        ['Payment', 1900],
        ['Order', 1500],
      ],
    ),
    { category: 'stage', value: 'sessions' },
    { bar: 5 },
    { options: { showValues: true } },
  ),
  gantt: fixture(
    'gantt',
    'Launch plan',
    'Workstreams for the spring launch.',
    rows(
      ['task', 'start', 'end'],
      [
        ['Research', '2025-03-03', '2025-03-14'],
        ['Design', '2025-03-10', '2025-03-28'],
        ['Build', '2025-03-24', '2025-04-25'],
        ['Content', '2025-04-07', '2025-04-25'],
        ['Testing', '2025-04-21', '2025-05-09'],
        ['Launch', '2025-05-12', '2025-05-16'],
      ],
    ),
    { label: 'task', start: 'start', end: 'end' },
    { bar: 6 },
  ),
  choropleth: fixture(
    'choropleth',
    'Unemployment by state',
    'Unemployment rate, percent, selected states.',
    rows(
      ['state', 'rate'],
      [
        ['CA', 5.3],
        ['TX', 4.1],
        ['NY', 4.4],
        ['FL', 3.3],
        ['IL', 4.8],
        ['WA', 4.6],
        ['NV', 5.6],
        ['OH', 4.2],
        ['GA', 3.6],
        ['ND', 2.1],
      ],
    ),
    { region: 'state', value: 'rate' },
    { region: 51 },
    { options: { geography: 'us-states' } },
  ),
  'symbol-map': fixture(
    'symbol-map',
    'Largest state economies',
    'GDP in trillions of dollars.',
    rows(
      ['state', 'gdp'],
      [
        ['CA', 3.9],
        ['TX', 2.6],
        ['NY', 2.2],
        ['FL', 1.6],
        ['IL', 1.1],
        ['PA', 1.0],
        ['OH', 0.9],
        ['GA', 0.8],
        ['WA', 0.8],
        ['NJ', 0.8],
      ],
    ),
    { region: 'state', size: 'gdp' },
    { symbol: 10 },
    { options: { geography: 'us-states' } },
  ),
  'tile-grid-map': fixture(
    'tile-grid-map',
    'Remote work share',
    'Share of workers mostly remote, percent.',
    rows(
      ['state', 'share'],
      [
        ['CA', 18],
        ['TX', 14],
        ['NY', 16],
        ['WA', 22],
        ['CO', 24],
        ['MA', 21],
        ['FL', 13],
        ['GA', 15],
        ['OR', 19],
        ['UT', 17],
        ['MS', 6],
        ['WV', 7],
      ],
    ),
    { region: 'state', value: 'share' },
    { tile: 51 },
  ),
  'hex-map': fixture(
    'hex-map',
    'Broadband coverage',
    'Households with fiber, percent.',
    rows(
      ['state', 'fiber'],
      [
        ['CA', 48],
        ['TX', 44],
        ['NY', 52],
        ['WA', 46],
        ['CO', 41],
        ['MA', 55],
        ['FL', 43],
        ['GA', 39],
        ['ND', 61],
        ['UT', 50],
        ['MS', 22],
        ['AK', 18],
      ],
    ),
    { region: 'state', value: 'fiber' },
    { tile: 51 },
  ),
  kpi: fixture(
    'kpi',
    'Annual recurring revenue',
    'ARR at the end of the quarter.',
    rows(
      ['quarter', 'arr'],
      [
        ['Q2', 1184000],
        ['Q3', 1284000],
      ],
    ),
    { value: 'arr', label: 'quarter' },
    { value: 1 },
    { format: { value: { style: 'currency', currency: 'USD', notation: 'compact' } } },
  ),
  'kpi-sparkline': fixture(
    'kpi-sparkline',
    'Weekly active users',
    'Users active in the last seven days.',
    monthly({ users: [8200, 8600, 9100, 8900, 9700, 10400, 10900, 11600] }),
    { x: 'month', value: 'users' },
    { value: 1, line: 1 },
  ),
  bullet: fixture(
    'bullet',
    'Quarterly targets',
    'Actual results against goals.',
    rows(
      ['metric', 'actual', 'goal'],
      [
        ['Revenue', 82, 100],
        ['New customers', 112, 100],
        ['Retention', 91, 95],
        ['NPS', 47, 60],
      ],
    ),
    { category: 'metric', value: 'actual', goal: 'goal' },
    { bar: 4, target: 4 },
  ),
  table: fixture(
    'table',
    'Top accounts',
    'Largest accounts by annual value.',
    rows(
      ['account', 'region', 'seats', 'value'],
      [
        ['Northwind', 'EMEA', 420, 182000],
        ['Contoso', 'NA', 380, 171000],
        ['Fabrikam', 'NA', 310, 140000],
        ['Tailspin', 'APAC', 260, 118000],
        ['Litware', 'EMEA', 190, 87000],
        ['Adatum', 'LATAM', 150, 64000],
      ],
    ),
    { value: 'value' },
    { row: 6 },
  ),
  'calendar-heatmap': fixture(
    'calendar-heatmap',
    'Daily commits',
    'Commits per day over twelve weeks.',
    Array.from({ length: 84 }, (_, i) => ({
      date: isoDay(Date.UTC(2025, 0, 6) + i * DAY_MS),
      commits: (i * 7) % 9,
    })),
    { date: 'date', value: 'commits' },
    { cell: 84 },
  ),
};

/** Fixtures in catalog order. */
export const FIXTURE_LIST_V2: readonly ChartFixtureV2[] = Object.values(FIXTURES_V2);
