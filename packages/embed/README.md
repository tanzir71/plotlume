# @plotlume/embed

The `<plotlume-chart>` web component. One script tag turns a chart spec v2 into an SVG chart on any
static page: GitHub Pages, docs sites, blogs and READMEs rendered as HTML.

## Use it on a page

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@plotlume/embed/dist/plotlume-chart.js"
></script>

<plotlume-chart>
  <script type="application/json">
    {
      "version": "2",
      "type": "pie",
      "title": "Traffic by device",
      "description": "Share of sessions.",
      "data": [
        { "device": "Mobile", "share": 61 },
        { "device": "Desktop", "share": 39 }
      ],
      "encoding": { "category": "device", "value": "share" }
    }
  </script>
</plotlume-chart>
```

The spec can also come from a `spec` attribute (JSON text) or a `src` URL. A `src` may point at a
JSON file next to the page or at the public API, which returns `{ "version": "2", "spec": ... }`:
`https://api.plotlume.com/v2/public/charts/<id>/spec`.

| Attribute | Values                        | Default              |
| --------- | ----------------------------- | -------------------- |
| `src`     | URL of a spec or API response |                      |
| `spec`    | Spec as JSON text             |                      |
| `theme`   | `light`, `dark`, `auto`       | `light`              |
| `width`   | 120 to 2400                   | width of the element |
| `height`  | 120 to 2400                   | 400                  |
| `chrome`  | `full`, `plot`                | `full`               |

The element fires `plotlume:render` with `{ type, width, height }` and `plotlume:error` with
`{ code, message }`.

## GitHub Pages

1. Run `pnpm --filter @plotlume/embed bundle`. It writes `dist/plotlume-chart.js`.
2. Copy `dist/plotlume-chart.js` and the files in `demo/` into the folder your Pages site publishes,
   and change the script `src` in `demo/index.html` to `./plotlume-chart.js`.
3. Push. Every `<plotlume-chart>` on the page renders in the browser; no server is involved.

For a static image instead of a script, use the SVG endpoint as an image source:
`<img src="https://api.plotlume.com/v2/public/charts/<id>/svg?theme=light" alt="...">`.
