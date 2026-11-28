import type { ChartFamily } from '@plotlume/contracts/chart-catalog';

/** One-line description per chart family, shown under family headings on public pages. */
export const FAMILY_BLURBS: Readonly<Record<ChartFamily, string>> = {
  time: 'Trends, launches and seasons',
  compare: 'Rank and compare categories',
  part: 'Shares that add up to 100%',
  distribution: 'Spread, skew and outliers',
  relationship: 'How two measures move together',
  flow: 'Funnels, budgets and timelines',
  maps: 'Anything with a place in it',
  numbers: 'Headline numbers and the detail',
};
