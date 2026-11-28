import {
  el,
  finishChart,
  isNumberColumn,
  label,
  labelOf,
  layoutPlot,
  markGroup,
  measureText,
  numberAt,
  numbers,
  truncate,
  cell,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Table: every column, a header row and one row per data row; numbers right-aligned; optional value bars. */
export const renderTable: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const columns: string[] = [];
  for (const row of rows)
    for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  const numeric = columns.map((key) => isNumberColumn(rows.map((row) => cell(row, key))));
  const texts = rows.map((row) => columns.map((key) => fmt.label(cell(row, key))));
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const natural = columns.map(
    (key, c) =>
      Math.max(measureText(key, 12), ...texts.map((t) => measureText(t[c] ?? '', 12))) + 24,
  );
  const scale =
    plot.width /
    Math.max(
      1,
      natural.reduce((a, b) => a + b, 0),
    );
  const widths = natural.map((w) => w * scale);
  const lefts = widths.map((_, c) => plot.x + widths.slice(0, c).reduce((a, b) => a + b, 0));
  const rowHeight = Math.min(30, plot.height / (rows.length + 1));
  const valueKey = spec.encoding.value;
  const valueMax = valueKey === undefined ? 0 : Math.max(0, ...numbers(rows, valueKey));
  const cellText = (text: string, c: number, y: number, header: boolean): string => {
    const width = widths[c] ?? 0;
    const content = truncate(text, width - 16, 12);
    const right = numeric[c] ?? false;
    const x = right ? (lefts[c] ?? 0) + width - 8 : (lefts[c] ?? 0) + 8;
    return label(ctx, content, x, y, {
      size: 'label',
      tone: header ? 'secondary' : 'text',
      anchor: right ? 'end' : 'start',
      middle: true,
      ...(header ? { weight: 600 } : {}),
    });
  };
  const header = columns.map((key, c) => cellText(key, c, plot.y + rowHeight / 2, true));
  header.push(
    el('line', {
      x1: plot.x,
      y1: plot.y + rowHeight,
      x2: plot.x + plot.width,
      y2: plot.y + rowHeight,
      stroke: palette.axis,
      'stroke-width': 1,
    }),
  );
  const body = rows.map((row, r) => {
    const top = plot.y + rowHeight * (r + 1);
    const parts: string[] = [];
    if (valueKey !== undefined && valueMax > 0) {
      const c = columns.indexOf(valueKey);
      const value = numberAt(row, valueKey) ?? 0;
      const width = ((widths[c] ?? 0) - 16) * (Math.max(0, value) / valueMax);
      parts.push(
        el('rect', {
          x: (lefts[c] ?? 0) + (widths[c] ?? 0) - 8 - width,
          y: top + 5,
          width,
          height: rowHeight - 10,
          fill: palette.areaFill,
        }),
      );
    }
    columns.forEach((_, c) =>
      parts.push(cellText(texts[r]?.[c] ?? '', c, top + rowHeight / 2, false)),
    );
    parts.push(
      el('line', {
        x1: plot.x,
        y1: top + rowHeight,
        x2: plot.x + plot.width,
        y2: top + rowHeight,
        stroke: palette.grid,
        'stroke-width': 1,
      }),
    );
    return markGroup(
      'row',
      {},
      parts,
      columns.map((key) => `${key}: ${labelOf(cell(row, key))}`).join(', '),
    );
  });
  return finishChart(ctx, [layout.legend, ...header, ...body]);
};
