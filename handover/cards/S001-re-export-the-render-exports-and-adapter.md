# S001: Re-export the render exports and adapters from @plotlume/render

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S001 (seam), phase 5 |
| Depends on | T044 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S001: render-exports -> render-entry (register): toHtmlDocument, toMermaid, toCanonicalJson, toEmbedSnippet, upgradeSpecV1, recommendCharts |
| Requirements | R4, R5, R6 |

**Create:** `packages/render/src/public-api.test.ts`

**Modify:** `packages/render/src/index.ts`

**Read only:** `packages/render/src/exports/html.ts`, `packages/render/src/upgrade.ts`, `packages/render/src/recommend.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S001`):

1. `pnpm --filter @plotlume/render test src/public-api.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/index.ts packages/render/src/public-api.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Importing `@plotlume/render` gives `toHtmlDocument`, `toMermaid`, `toCanonicalJson`, `toEmbedSnippet`, `upgradeSpecV1` and `recommendCharts` next to `renderChart`.

## Context

Seam render-exports → render-entry (register). Cards T039-T044 built the six functions. The package entry `packages/render/src/index.ts` is the planner scaffold with the anchor `// @seam:public-exports`. Later cards (gallery, embed, API, web) import these names from `@plotlume/render`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `toHtmlDocument`: a standalone HTML page with the inline SVG and an accessible data table. */
export type ToHtmlDocument = (spec: unknown, options?: HtmlExportOptions) => string;

/** `toMermaid`: Mermaid source for line, multi-line, column, bar, pie and donut; null for other types. */
export type ToMermaid = (spec: unknown) => string | null;

/** `toCanonicalJson`: the validated spec as JSON with object keys sorted, two-space indent, trailing newline. */
export type ToCanonicalJson = (spec: unknown) => string;

/** `toEmbedSnippet`: HTML that renders the chart on any static page (GitHub Pages, docs, blogs). */
export type ToEmbedSnippet = (spec: unknown, options?: EmbedSnippetOptions) => string;

/** Signature of `upgradeSpecV1` in `@plotlume/render`. */
export type UpgradeSpecV1 = (spec: ChartSpecV1) => ChartSpecV2;

/** `recommendCharts`: ranked chart suggestions for a dataset; every suggestion forms a valid v2 spec. */
export type RecommendCharts = (rows: readonly ScalarRow[], limit?: number) => ChartRecommendation[];

export interface ChartRecommendation {
  readonly type: ChartTypeV2;
  readonly encoding: EncodingV2;
  /** One sentence shown to the user, e.g. "Revenue over time". */
  readonly reason: string;
}
```

## Touch list

### packages/render/src/index.ts (modify)

Anchor: `// @seam:public-exports`

Insert directly above the anchor:

```ts
export { toHtmlDocument } from './exports/html.js';
export { toMermaid } from './exports/mermaid.js';
export { toCanonicalJson } from './exports/json.js';
export { toEmbedSnippet } from './exports/embed-snippet.js';
export { upgradeSpecV1 } from './upgrade.js';
export { recommendCharts } from './recommend.js';
export type {
  ChartRecommendation,
  HtmlExportOptions,
  EmbedSnippetOptions,
} from '@plotlume/contracts/render-api';
```

Before:

```ts
export type { RenderOptions, RenderResult } from '@plotlume/contracts/render-api';
export type { ChartSpecV2, ChartTypeV2 } from '@plotlume/contracts/spec-v2';
// @seam:public-exports
```

After:

```ts
export type { RenderOptions, RenderResult } from '@plotlume/contracts/render-api';
export type { ChartSpecV2, ChartTypeV2 } from '@plotlume/contracts/spec-v2';
export { toHtmlDocument } from './exports/html.js';
export { toMermaid } from './exports/mermaid.js';
export { toCanonicalJson } from './exports/json.js';
export { toEmbedSnippet } from './exports/embed-snippet.js';
export { upgradeSpecV1 } from './upgrade.js';
export { recommendCharts } from './recommend.js';
export type {
  ChartRecommendation,
  HtmlExportOptions,
  EmbedSnippetOptions,
} from '@plotlume/contracts/render-api';
// @seam:public-exports
```

### packages/render/src/public-api.test.ts (create)

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { describe, expect, it } from 'vitest';

import * as api from './index.js';

describe('@plotlume/render public entry', () => {
  it('exports the renderer, the exports and the adapters', () => {
    expect(Object.keys(api).sort()).toEqual([
      'RenderError',
      'recommendCharts',
      'renderChart',
      'supportedTypes',
      'toCanonicalJson',
      'toEmbedSnippet',
      'toHtmlDocument',
      'toMermaid',
      'upgradeSpecV1',
    ]);
  });

  it('renders through every export', () => {
    const spec = FIXTURES_V2.column.spec;
    expect(api.renderChart(spec).svg.startsWith('<svg ')).toBe(true);
    expect(api.toHtmlDocument(spec)).toContain('<figure><svg ');
    expect(api.toMermaid(spec)).toContain('xychart-beta');
    expect(api.toCanonicalJson(spec)).toContain('"type": "column"');
    expect(api.toEmbedSnippet(spec)).toContain('<plotlume-chart>');
    expect(api.recommendCharts(spec.data, 1)).toHaveLength(1);
  });
});
```

## Steps

1. Open `packages/render/src/index.ts`. Insert the code from the touch list directly above `// @seam:public-exports`. Keep the anchor line.
2. Create `packages/render/src/public-api.test.ts` exactly as given in the touch list.
3. Run `pnpm exec prettier --write packages/render/src/index.ts`.
4. Run `pnpm exec prettier --write packages/render/src/public-api.test.ts`.
5. Run the gate (see Verify).

## Acceptance criteria

- WHEN a consumer imports the package entry THE SYSTEM SHALL expose exactly the renderer, the exports and the adapters. (test: "exports the renderer, the exports and the adapters")
- WHEN each export is called with a fixture THE SYSTEM SHALL return its output through the entry. (test: "renders through every export")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S001`.
The last line must be `GATE PASS S001`. If it prints `GATE FAIL S001 scope`, you changed a file
or line outside the touch list: undo that change.

## Do NOT

- Do not change any line other than the insertions in the touch list.
- Do not move, rename or delete any `@seam:` anchor line.
- Do not edit the producer's or the consumer's module code beyond the touch list.
- Do not edit contract files, package manifests or lockfiles.

## Done when

- `verify.ps1 -Card S001` prints `GATE PASS S001`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S001: Re-export the render exports and adapters from @plotlume/render
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
