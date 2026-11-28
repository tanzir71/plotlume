# T052: Document the render and embed packages

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T052 (build), phase 8 |
| Depends on | S004 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R12 |

**Create:** `packages/render/README.md`, `packages/embed/README.md`, `packages/render/src/readme.test.ts`, `packages/embed/src/readme.test.ts`

**Modify:** none

**Read only:** `packages/render/src/index.ts`, `packages/embed/src/index.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T052`):

1. `pnpm --filter @plotlume/render test src/readme.test.ts` -> exit 0, output contains `Tests  1 passed (1)`
2. `pnpm --filter @plotlume/embed test src/readme.test.ts` -> exit 0, output contains `Tests  1 passed (1)`
3. `pnpm exec prettier --check packages/render/README.md packages/embed/README.md packages/render/src/readme.test.ts packages/embed/src/readme.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The two package READMEs explain rendering, every export, the gallery, the `<plotlume-chart>` attributes and events, and the GitHub Pages recipe; tests keep them in step with the code.

## Context

Module docs. The render README must name every public export of `@plotlume/render`; the embed README must name the script URL, every attribute and both events.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** Default script URL used in embed snippets (the npm package served by jsDelivr). */
export const DEFAULT_EMBED_SCRIPT_URL =
  'https://cdn.jsdelivr.net/npm/@plotlume/embed/dist/plotlume-chart.js';

/** Observed attributes, in this order. */
export const EMBED_ATTRIBUTES = ['src', 'spec', 'theme', 'width', 'height', 'chrome'] as const;

export const EMBED_EVENTS = { render: 'plotlume:render', error: 'plotlume:error' } as const;
```

## Current state

Neither README exists yet.

## Steps

1. Create `packages/render/README.md` with exactly this content:

````markdown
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
````

2. Create `packages/embed/README.md` with exactly this content:

````markdown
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
````

3. Create `packages/render/src/readme.test.ts` with exactly this content:

```ts
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import * as api from './index.js';

describe('README', () => {
  it('documents every public export', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    for (const name of Object.keys(api).filter((key) => key !== 'RenderError')) {
      expect(readme).toContain(`\`${name}\``);
    }
  });
});
```

4. Create `packages/embed/src/readme.test.ts` with exactly this content:

```ts
// @vitest-environment node
import { readFileSync } from 'node:fs';

import {
  DEFAULT_EMBED_SCRIPT_URL,
  EMBED_ATTRIBUTES,
  EMBED_EVENTS,
} from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

describe('README', () => {
  it('documents the script URL, every attribute and both events', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    expect(readme).toContain(DEFAULT_EMBED_SCRIPT_URL);
    for (const attribute of EMBED_ATTRIBUTES) expect(readme).toContain(`| \`${attribute}\``);
    expect(readme).toContain(EMBED_EVENTS.render);
    expect(readme).toContain(EMBED_EVENTS.error);
    expect(readme).toContain('## GitHub Pages');
  });
});
```

5. Run `pnpm exec prettier --write packages/render/README.md`.

6. Run `pnpm exec prettier --write packages/embed/README.md`.

7. Run `pnpm exec prettier --write packages/render/src/readme.test.ts`.

8. Run `pnpm exec prettier --write packages/embed/src/readme.test.ts`.

9. Run the gate (see Verify).

## Acceptance criteria

- WHEN the render README is checked THE SYSTEM SHALL find every public export named. (test: "documents every public export")
- WHEN the embed README is checked THE SYSTEM SHALL find the script URL, attributes, events and Pages recipe. (test: "documents the script URL, every attribute and both events")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T052`.
The last line must be `GATE PASS T052`. On `GATE FAIL T052 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.

## Done when

- `verify.ps1 -Card T052` prints `GATE PASS T052`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T052: Document the render and embed packages
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
