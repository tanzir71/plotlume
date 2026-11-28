import {
  cell,
  extent,
  finishChart,
  label,
  layoutPlot,
  mark,
  numberAt,
  numbers,
  parseDate,
  sequentialColor,
  type ChartRenderer,
} from '../../kernel/index.js';

const DAY = 86_400_000;
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

/** Calendar heatmap: one cell per day from the first to the last date, weeks as columns, Monday on top. */
export const renderCalendarHeatmap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const dateKey = spec.encoding.date!;
  const valueKey = spec.encoding.value!;
  const values = new Map<number, number>();
  for (const row of rows) {
    const ms = parseDate(cell(row, dateKey));
    const value = numberAt(row, valueKey);
    if (ms !== null && value !== null) values.set(Math.floor(ms / DAY) * DAY, value);
  }
  const days = [...values.keys()];
  const first = Math.min(...days);
  const last = Math.max(...days);
  const weekday = (ms: number): number => (new Date(ms).getUTCDay() + 6) % 7;
  const start = first - weekday(first) * DAY;
  const weeks = Math.floor((last - start) / DAY / 7) + 1;
  const domain = extent(numbers(rows, valueKey));
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const size = Math.min(26, (plot.width - 32) / weeks, (plot.height - 20) / 7);
  const x0 = plot.x + 32;
  const y0 = plot.y + 20;
  const parts: string[] = WEEKDAYS.map((name, d) =>
    name === ''
      ? ''
      : label(ctx, name, plot.x, y0 + d * size + size / 2, {
          size: 'tick',
          tone: 'muted',
          middle: true,
        }),
  );
  let lastMonth = -1;
  for (let ms = first; ms <= last; ms += DAY) {
    const week = Math.floor((ms - start) / DAY / 7);
    const value = values.get(ms);
    const date = new Date(ms);
    if (date.getUTCMonth() !== lastMonth && weekday(ms) === 0) {
      lastMonth = date.getUTCMonth();
      parts.push(
        label(ctx, fmt.date(ms, 'month'), x0 + week * size, plot.y + 10, {
          size: 'tick',
          tone: 'muted',
        }),
      );
    }
    parts.push(
      mark(
        'cell',
        'rect',
        {
          x: x0 + week * size + 1,
          y: y0 + weekday(ms) * size + 1,
          width: size - 2,
          height: size - 2,
          rx: 2,
          fill: value === undefined ? palette.muted : sequentialColor(palette, value, domain),
        },
        `${date.toISOString().slice(0, 10)}: ${value === undefined ? 'no data' : fmt.value(value)}`,
      ),
    );
  }
  return finishChart(ctx, [layout.legend, ...parts]);
};
