# S002: Register plotlume-chart with the real renderer in the embed entry

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S002 (seam), phase 6 |
| Depends on | T046 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S002: embed-element -> embed-entry (wire-call): definePlotlumeChart, createPlotlumeChartElement |
| Requirements | R8 |

**Create:** `packages/embed/src/index.test.ts`

**Modify:** `packages/embed/src/index.ts`

**Read only:** `packages/embed/src/element.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S002`):

1. `pnpm --filter @plotlume/embed test src/index.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/embed typecheck` -> exit 0
3. `pnpm exec prettier --check packages/embed/src/index.ts packages/embed/src/index.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Importing `@plotlume/embed` registers `<plotlume-chart>` with `renderChart` from `@plotlume/render`, so a fixture renders end to end inside the shadow root.

## Context

Seam embed-element → embed-entry (wire-call). Card T046 built `definePlotlumeChart`; `@plotlume/render` is already a dependency of `@plotlume/embed` (planner manifest). The bundle (T047) and the demo (T048) use this entry.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `definePlotlumeChart` in @plotlume/embed: registers the element once; no-op without customElements. */
export type DefinePlotlumeChart = (render: RenderChart, name?: string) => void;

/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

export const EMBED_ELEMENT_NAME = 'plotlume-chart';
```

## Touch list

### packages/embed/src/index.ts (modify)

Anchor: `// @seam:embed-entry`

Insert directly above the anchor:

```ts
import { renderChart } from '@plotlume/render';

import { definePlotlumeChart } from './element.js';

export { createPlotlumeChartElement, definePlotlumeChart } from './element.js';
definePlotlumeChart(renderChart);
```

Before:

```ts
/** Public entry of @plotlume/embed. Importing it registers <plotlume-chart> in browsers. */
export { EMBED_ELEMENT_NAME, EMBED_EVENTS } from '@plotlume/contracts/render-api';
// @seam:embed-entry
```

After:

```ts
/** Public entry of @plotlume/embed. Importing it registers <plotlume-chart> in browsers. */
export { EMBED_ELEMENT_NAME, EMBED_EVENTS } from '@plotlume/contracts/render-api';
import { renderChart } from '@plotlume/render';

import { definePlotlumeChart } from './element.js';

export { createPlotlumeChartElement, definePlotlumeChart } from './element.js';
definePlotlumeChart(renderChart);
// @seam:embed-entry
```

### packages/embed/src/index.test.ts (create)

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { EMBED_ELEMENT_NAME } from '@plotlume/contracts/render-api';
import { countMarks } from '@plotlume/contracts/render-conformance';
import { describe, expect, it } from 'vitest';

import { definePlotlumeChart } from './index.js';

describe('@plotlume/embed entry', () => {
  it('registers <plotlume-chart> with the real renderer on import', () => {
    expect(customElements.get(EMBED_ELEMENT_NAME)).toBeDefined();
    expect(typeof definePlotlumeChart).toBe('function');
  });

  it('renders a fixture end to end inside the shadow root', () => {
    const element = document.createElement(EMBED_ELEMENT_NAME);
    element.setAttribute('spec', JSON.stringify(FIXTURES_V2.pie.spec));
    document.body.append(element);
    const svg = element.shadowRoot?.innerHTML ?? '';
    expect(countMarks(svg)).toEqual({ slice: 4 });
    expect(svg).toContain('<title id="pl1-title">Traffic by device</title>');
    element.remove();
  });
});
```

## Steps

1. Open `packages/embed/src/index.ts`. Insert the code from the touch list directly above `// @seam:embed-entry`. Keep the anchor line.
2. Create `packages/embed/src/index.test.ts` exactly as given in the touch list.
3. Run `pnpm exec prettier --write packages/embed/src/index.ts`.
4. Run `pnpm exec prettier --write packages/embed/src/index.test.ts`.
5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the entry is imported THE SYSTEM SHALL register the element. (test: "registers <plotlume-chart> with the real renderer on import")
- WHEN a fixture spec is set on the element THE SYSTEM SHALL render its marks in the shadow root. (test: "renders a fixture end to end inside the shadow root")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S002`.
The last line must be `GATE PASS S002`. If it prints `GATE FAIL S002 scope`, you changed a file
or line outside the touch list: undo that change.

## Do NOT

- Do not change any line other than the insertions in the touch list.
- Do not move, rename or delete any `@seam:` anchor line.
- Do not edit the producer's or the consumer's module code beyond the touch list.
- Do not edit contract files, package manifests or lockfiles.

## Done when

- `verify.ps1 -Card S002` prints `GATE PASS S002`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S002: Register plotlume-chart with the real renderer in the embed entry
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
