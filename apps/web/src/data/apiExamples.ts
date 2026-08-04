import type { CreateChartResponse } from '@plotlume/contracts';

export const exampleCreateChartResponse = {
  id: 'chart_01HZX',
  status: 'ready',
  chart: {
    version: '1',
    type: 'area',
    title: 'Revenue grew 45%',
    description: 'Annual revenue from 2024 to 2026.',
    data: [
      { year: 2024, revenue: 64 },
      { year: 2025, revenue: 78 },
      { year: 2026, revenue: 93 },
    ],
    xKey: 'year',
    series: [{ key: 'revenue', label: 'Revenue' }],
  },
  card: {
    title: 'Revenue grew 45%',
    summary: 'Revenue rose from 64 to 93.',
    findings: ['Revenue reached a new high in 2026.'],
  },
  embed_url: 'https://plotlume.com/e/7xk9p2r4',
  credits: { charged: 1, balance: 49 },
} satisfies CreateChartResponse;

export const exampleCreateChartResponseCode = JSON.stringify(exampleCreateChartResponse, null, 2);
