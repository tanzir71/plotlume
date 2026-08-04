import type { CreateChartResponse, Mode } from '@plotlume/contracts';

export interface ChartHistoryItem {
  id: string;
  title: string;
  type: string;
  mode: Mode;
  createdAt: number;
  embedUrl: string;
}

const historyKey = 'plotlume-chart-history';

export function readChartHistory(): ChartHistoryItem[] {
  try {
    const value = JSON.parse(sessionStorage.getItem(historyKey) ?? '[]') as unknown;
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is ChartHistoryItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ChartHistoryItem).id === 'string' &&
        typeof (item as ChartHistoryItem).title === 'string',
    );
  } catch {
    return [];
  }
}

export function writeChartHistory(items: ChartHistoryItem[]): void {
  sessionStorage.setItem(historyKey, JSON.stringify(items.slice(0, 50)));
}

export function appendChartHistory(response: CreateChartResponse, mode: Mode): ChartHistoryItem[] {
  const next = [
    {
      id: response.id,
      title: response.card.title,
      type: response.chart.type,
      mode,
      createdAt: Date.now(),
      embedUrl: response.embed_url,
    },
    ...readChartHistory().filter((item) => item.id !== response.id),
  ];
  writeChartHistory(next);
  return next;
}
