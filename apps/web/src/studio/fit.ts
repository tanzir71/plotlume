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
