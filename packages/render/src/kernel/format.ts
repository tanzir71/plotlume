import type { FormatOptions, ScalarValue } from '@plotlume/contracts';

/** Number and date formatting. All dates are formatted in UTC. Default locale 'en-US'. */

export type TimeUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

export interface Formatter {
  /** A data value, using `spec.format.value` (default: up to 2 fraction digits). */
  value(n: number): string;
  /** An axis tick: like `value`, but compact notation when |n| >= 10,000 and no notation is set. */
  tick(n: number): string;
  /** A share between 0 and 1 as a percent with up to 1 fraction digit, e.g. 0.425 → "42.5%". */
  percent(share: number): string;
  /** A UTC date at the given granularity, e.g. month → "Mar 25", quarter → "Q1 2025". */
  date(ms: number, unit: TimeUnit): string;
  /** A cell for display: numbers via `value`, null as '–', anything else via String(). */
  label(value: ScalarValue): string;
}

const DATE_UNITS: Readonly<Record<Exclude<TimeUnit, 'quarter'>, Intl.DateTimeFormatOptions>> = {
  day: { month: 'short', day: 'numeric' },
  week: { month: 'short', day: 'numeric' },
  month: { month: 'short', year: '2-digit' },
  year: { year: 'numeric' },
};

export function createFormatter(format?: FormatOptions): Formatter {
  const locale = format?.locale ?? 'en-US';
  const valueOptions: Intl.NumberFormatOptions = { maximumFractionDigits: 2, ...format?.value };
  if (
    valueOptions.minimumFractionDigits !== undefined &&
    valueOptions.maximumFractionDigits !== undefined &&
    valueOptions.minimumFractionDigits > valueOptions.maximumFractionDigits
  ) {
    valueOptions.maximumFractionDigits = valueOptions.minimumFractionDigits;
  }
  const valueFormat = new Intl.NumberFormat(locale, valueOptions);
  const compactFormat = new Intl.NumberFormat(locale, {
    ...valueOptions,
    notation: 'compact',
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  });
  const percentFormat = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const dateFormats = new Map<TimeUnit, Intl.DateTimeFormat>();
  const dateFormat = (unit: Exclude<TimeUnit, 'quarter'>): Intl.DateTimeFormat => {
    let formatter = dateFormats.get(unit);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat(locale, {
        timeZone: 'UTC',
        ...(format?.date ?? DATE_UNITS[unit]),
      });
      dateFormats.set(unit, formatter);
    }
    return formatter;
  };

  const value = (n: number): string => valueFormat.format(n);
  return {
    value,
    tick(n) {
      if (Math.abs(n) >= 10_000 && format?.value?.notation === undefined)
        return compactFormat.format(n);
      return valueFormat.format(n);
    },
    percent: (share) => percentFormat.format(share),
    date(ms, unit) {
      if (unit === 'quarter' && format?.date === undefined) {
        const date = new Date(ms);
        return `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${date.getUTCFullYear()}`;
      }
      return dateFormat(unit === 'quarter' ? 'month' : unit).format(ms);
    },
    label(cellValue) {
      if (cellValue === null) return '–';
      if (typeof cellValue === 'number') return value(cellValue);
      return String(cellValue);
    },
  };
}
