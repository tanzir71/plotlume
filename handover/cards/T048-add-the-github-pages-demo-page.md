# T048: Add the GitHub Pages demo page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T048 (build), phase 6 |
| Depends on | T047 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R9 |

**Create:** `packages/embed/demo/index.html`, `packages/embed/demo/revenue-by-channel.json`, `packages/embed/src/demo.test.ts`

**Modify:** none

**Read only:** `packages/embed/scripts/bundle.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T048`):

1. `pnpm --filter @plotlume/embed test src/demo.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm exec prettier --check packages/embed/demo/index.html packages/embed/demo/revenue-by-channel.json packages/embed/src/demo.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`packages/embed/demo/` holds a static page that shows three charts (inline JSON, a JSON file via `src`, dark plot-only) using only `../dist/plotlume-chart.js`; it works on GitHub Pages without a server.

## Context

Module embed-demo. The page loads the bundle from T047. The test reads the files from disk in the node environment and validates every spec with `chartSpecV2Schema`.

## Contracts (do not modify)

```ts
// packages/contracts/src/spec-v2.ts
export const chartSpecV2Schema: z.ZodType<ChartSpecV2>;  // zod schema; safeParse(spec).success is true for a valid spec
```

## Current state

`packages/embed/demo/` does not exist yet; creating the files creates the folder.

## Steps

1. Create `packages/embed/demo/index.html` with exactly this content:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Plotlume embed demo</title>
    <script type="module" src="../dist/plotlume-chart.js"></script>
    <style>
      body {
        margin: 0 auto;
        max-width: 760px;
        padding: 32px 16px;
        font-family: system-ui, sans-serif;
        color: #15181b;
      }
      plotlume-chart {
        margin: 24px 0;
      }
    </style>
  </head>
  <body>
    <h1>Plotlume embed demo</h1>
    <p>Three ways to put a chart on a static page such as GitHub Pages.</p>

    <h2>1. Inline JSON</h2>
    <plotlume-chart>
      <script type="application/json">
        {
          "version": "2",
          "type": "line",
          "title": "Monthly revenue",
          "description": "Revenue in thousands of dollars.",
          "data": [
            { "month": "2025-01", "revenue": 42 },
            { "month": "2025-02", "revenue": 45 },
            { "month": "2025-03", "revenue": 51 },
            { "month": "2025-04", "revenue": 49 },
            { "month": "2025-05", "revenue": 58 },
            { "month": "2025-06", "revenue": 63 }
          ],
          "encoding": { "x": "month", "series": [{ "key": "revenue", "label": "Revenue" }] }
        }
      </script>
    </plotlume-chart>

    <h2>2. A JSON file next to the page</h2>
    <plotlume-chart src="./revenue-by-channel.json" height="360"></plotlume-chart>

    <h2>3. Dark theme, plot only</h2>
    <plotlume-chart theme="dark" chrome="plot" height="320">
      <script type="application/json">
        {
          "version": "2",
          "type": "donut",
          "title": "Budget allocation",
          "description": "Share of the 2025 budget.",
          "data": [
            { "area": "Product", "amount": 38 },
            { "area": "Sales", "amount": 24 },
            { "area": "Marketing", "amount": 18 },
            { "area": "Operations", "amount": 12 },
            { "area": "Research", "amount": 8 }
          ],
          "encoding": { "category": "area", "value": "amount" }
        }
      </script>
    </plotlume-chart>
  </body>
</html>
```

2. Create `packages/embed/demo/revenue-by-channel.json` with exactly this content:

```json
{
  "version": "2",
  "type": "bar",
  "title": "Revenue by channel",
  "description": "Revenue in 2025, thousands of dollars.",
  "data": [
    { "channel": "Search", "revenue": 480 },
    { "channel": "Direct", "revenue": 310 },
    { "channel": "Social", "revenue": 220 },
    { "channel": "Email", "revenue": 140 },
    { "channel": "Referral", "revenue": 90 }
  ],
  "encoding": { "category": "channel", "value": "revenue" },
  "options": { "sort": "desc", "showValues": true }
}
```

3. Create `packages/embed/src/demo.test.ts` with exactly this content:

```ts
// @vitest-environment node
import { readFileSync } from 'node:fs';

import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

const read = (name: string): string =>
  readFileSync(new URL(`../demo/${name}`, import.meta.url), 'utf8');

describe('GitHub Pages demo', () => {
  it('loads the bundle and shows three charts', () => {
    const html = read('index.html');
    expect(html).toContain('<script type="module" src="../dist/plotlume-chart.js"></script>');
    expect(html.match(/<plotlume-chart[\s>]/g)).toHaveLength(3);
    expect(html).toContain('src="./revenue-by-channel.json"');
  });

  it('contains only valid v2 specs', () => {
    const html = read('index.html');
    const inline = [...html.matchAll(/<script type="application\/json">([\s\S]*?)<\/script>/g)].map(
      (match) => JSON.parse(match[1]!) as unknown,
    );
    expect(inline).toHaveLength(2);
    for (const spec of [...inline, JSON.parse(read('revenue-by-channel.json')) as unknown]) {
      expect(chartSpecV2Schema.safeParse(spec).success).toBe(true);
    }
  });
});
```

4. Run `pnpm exec prettier --write packages/embed/demo/index.html`.

5. Run `pnpm exec prettier --write packages/embed/demo/revenue-by-channel.json`.

6. Run `pnpm exec prettier --write packages/embed/src/demo.test.ts`.

7. Run the gate (see Verify).

## Acceptance criteria

- WHEN the demo files are read THE SYSTEM SHALL satisfy "loads the bundle and shows three charts". (test: "loads the bundle and shows three charts")
- WHEN the demo files are read THE SYSTEM SHALL satisfy "contains only valid v2 specs". (test: "contains only valid v2 specs")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T048`.
The last line must be `GATE PASS T048`. On `GATE FAIL T048 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.

## Done when

- `verify.ps1 -Card T048` prints `GATE PASS T048`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T048: Add the GitHub Pages demo page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
