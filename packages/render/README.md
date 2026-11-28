# @plotlume/render

Framework-free SVG renderer for Plotlume chart spec v2. It draws 46 chart types in 8 families from one
JSON document, with the flat Plotlume palette in light and dark. No DOM, no canvas and no runtime
dependencies beyond `@plotlume/contracts`, so it runs in browsers, Node, Deno and Cloudflare Workers.

## Render a chart

```ts
import { renderChart } from '@plotlume/render';

const { svg } = renderChart(
  {
    version: '2',
    type: 'column',
    title: 'Visits by channel',
    description: 'Visits in March 2025, thousands.',
    data: [
      { channel: 'Search', visits: 48 },
      { channel: 'Direct', visits: 31 },
    ],
    encoding: { category: 'channel', value: 'visits' },
  },
  { theme: 'dark', width: 640, height: 400 },
);
```

`renderChart` validates the spec and throws a `RenderError` with the code `invalid_spec`,
`invalid_options` or `unsupported_type`.

## Exports

| Function          | Output                                                          |
| ----------------- | --------------------------------------------------------------- |
| `renderChart`     | SVG string with title, description and tooltips                 |
| `toHtmlDocument`  | Standalone HTML page with the SVG and an accessible data table  |
| `toMermaid`       | Mermaid source for line, multi-line, column, bar, pie and donut |
| `toCanonicalJson` | The validated spec as sorted, stable JSON                       |
| `toEmbedSnippet`  | HTML for any static page, using the `<plotlume-chart>` element  |
| `upgradeSpecV1`   | A stored v1 spec as the closest v2 chart                        |
| `recommendCharts` | Ranked chart suggestions for a dataset                          |
| `supportedTypes`  | The chart types this build can draw                             |

## Gallery

`pnpm --filter @plotlume/render gallery` writes `dist/gallery/index.html` (light), `dark.html` and
one SVG per chart type. The folder can be published as is, for example on GitHub Pages.
