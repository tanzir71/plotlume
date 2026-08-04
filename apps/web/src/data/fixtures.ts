import type { ChartSpecV1 } from '@plotlume/contracts';

export const revenueSpec: ChartSpecV1 = {
  version: '1',
  type: 'area',
  title: 'Revenue grew 38% as expansion accelerated',
  description: 'Annual revenue from 2022 through 2026 in millions of US dollars.',
  data: [
    { year: '2022', revenue: 50 },
    { year: '2023', revenue: 56 },
    { year: '2024', revenue: 64 },
    { year: '2025', revenue: 83 },
    { year: '2026', revenue: 93 },
  ],
  xKey: 'year',
  series: [{ key: 'revenue', label: 'Revenue (M USD)' }],
  axis: { x: { label: 'Year' }, y: { label: 'Revenue', min: 0 } },
};

export const playgroundSpec: ChartSpecV1 = {
  version: '1',
  type: 'area',
  title: 'Monthly revenue gained momentum in Q2',
  description: 'Monthly revenue from January through June.',
  data: [
    { month: 'Jan', revenue: 42 },
    { month: 'Feb', revenue: 46 },
    { month: 'Mar', revenue: 49 },
    { month: 'Apr', revenue: 61 },
    { month: 'May', revenue: 72 },
    { month: 'Jun', revenue: 81 },
  ],
  xKey: 'month',
  series: [{ key: 'revenue', label: 'Revenue' }],
  axis: { y: { label: 'Revenue', min: 0 } },
};

export const revenueInsight = {
  summary:
    'Revenue increased from 50 in 2022 to 93 in 2026, a 38% total growth. Growth accelerated after 2024, with the largest gain in the final year.',
  findings: [
    { body: 'Revenue reached a new high in 2026 at 93, up 20% year over year.' },
    { body: 'Growth accelerated after 2024, adding 29 units across the last two years.' },
  ],
};

export const docsInsight = {
  summary:
    'Revenue increased from $50M in 2022 to $93M in 2026, a total growth of 86%. Growth accelerated in 2025, with year-over-year expansion of 30%.',
  findings: [
    { body: 'Growth momentum strengthened in 2025, adding $19M versus 2024.' },
    { body: 'Five-year CAGR of 16% reflects consistent expansion.' },
  ],
};

export const playgroundInsight = {
  summary:
    'Revenue increased from 42 in January to 81 in June, with the strongest growth occurring in Q2.',
  findings: [
    {
      title: 'Q2 acceleration',
      body: 'Revenue grew by 49% from April to June, compared to 17% in Q1.',
    },
    { title: 'Momentum building', body: 'Month-over-month gains increased each month in Q2.' },
  ],
};

export const fixtureJson = `{
  "data": [
    { "month": "Jan", "revenue": 42 },
    { "month": "Feb", "revenue": 46 },
    { "month": "Mar", "revenue": 49 },
    { "month": "Apr", "revenue": 61 },
    { "month": "May", "revenue": 72 },
    { "month": "Jun", "revenue": 81 }
  ]
}`;

export const fixtureCsv = `month,revenue
Jan,42
Feb,46
Mar,49
Apr,61
May,72
Jun,81`;
