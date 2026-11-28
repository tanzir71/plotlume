import {
  cell,
  extent,
  finishChart,
  label,
  layoutPlot,
  mark,
  matchTile,
  numberAt,
  numbers,
  sequentialColor,
  textOn,
  US_TILES,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Tile grid map: every US state as an equal square on an 11 x 8 grid, filled on the sequential ramp. */
export const renderTileGridMap: ChartRenderer = (ctx) => {
  const { spec, rows, palette, fmt } = ctx;
  const regionKey = spec.encoding.region!;
  const valueKey = spec.encoding.value!;
  const domain = extent(numbers(rows, valueKey));
  const values = new Map<string, number>();
  for (const row of rows) {
    const tile = matchTile(cell(row, regionKey));
    const value = numberAt(row, valueKey);
    if (tile && value !== null) values.set(tile.postal, value);
  }
  const layout = layoutPlot(ctx, []);
  const plot = layout.plot;
  const size = Math.min(plot.width / 11, plot.height / 8);
  const x0 = plot.x + (plot.width - size * 11) / 2;
  const y0 = plot.y + (plot.height - size * 8) / 2;
  const marks: string[] = [];
  for (const tile of US_TILES) {
    const value = values.get(tile.postal);
    const fill = value === undefined ? palette.muted : sequentialColor(palette, value, domain);
    const x = x0 + tile.col * size + 1;
    const y = y0 + tile.row * size + 1;
    marks.push(
      mark(
        'tile',
        'rect',
        { x, y, width: size - 2, height: size - 2, rx: 2, fill },
        `${tile.name}: ${value === undefined ? 'no data' : fmt.value(value)}`,
      ),
      label(ctx, tile.postal, x + (size - 2) / 2, y + (size - 2) / 2, {
        size: 'tick',
        fill: textOn(palette, fill),
        anchor: 'middle',
        middle: true,
      }),
    );
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
