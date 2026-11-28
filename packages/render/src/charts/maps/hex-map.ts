import {
  cell,
  extent,
  finishChart,
  label,
  layoutPlot,
  mark,
  matchTile,
  num,
  numberAt,
  numbers,
  sequentialColor,
  textOn,
  US_TILES,
  type ChartRenderer,
} from '../../kernel/index.js';

/** Hex map: every US state as a pointy-top hexagon; odd grid rows shift right by half a hexagon. */
export const renderHexMap: ChartRenderer = (ctx) => {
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
  // Hex width w, height h = w * 2 / sqrt(3); rows step 0.75 h; 11.5 widths and 7 * 0.75 + 1 heights must fit.
  const width = Math.min(plot.width / 11.5, plot.height / ((7 * 0.75 + 1) * (2 / Math.sqrt(3))));
  const height = (width * 2) / Math.sqrt(3);
  const totalWidth = width * 11.5;
  const totalHeight = height * (7 * 0.75 + 1);
  const x0 = plot.x + (plot.width - totalWidth) / 2;
  const y0 = plot.y + (plot.height - totalHeight) / 2;
  const radius = (height / 2) * 0.94;
  const marks: string[] = [];
  for (const tile of US_TILES) {
    const value = values.get(tile.postal);
    const fill = value === undefined ? palette.muted : sequentialColor(palette, value, domain);
    const cx = x0 + width / 2 + tile.col * width + (tile.row % 2 === 1 ? width / 2 : 0);
    const cy = y0 + height / 2 + tile.row * height * 0.75;
    const points = [0, 1, 2, 3, 4, 5]
      .map((k) => {
        const angle = ((60 * k - 90) * Math.PI) / 180;
        return `${num(cx + radius * Math.cos(angle))},${num(cy + radius * Math.sin(angle))}`;
      })
      .join(' ');
    marks.push(
      mark(
        'tile',
        'polygon',
        { points, fill },
        `${tile.name}: ${value === undefined ? 'no data' : fmt.value(value)}`,
      ),
      label(ctx, tile.postal, cx, cy, {
        size: 'tick',
        fill: textOn(palette, fill),
        anchor: 'middle',
        middle: true,
      }),
    );
  }
  return finishChart(ctx, [layout.legend, ...marks]);
};
