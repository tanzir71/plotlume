# T039: Export a chart as a standalone HTML page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T039 (build), phase 5 |
| Depends on | C4 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R4 |

**Create:** `packages/render/src/exports/html.ts`, `packages/render/src/exports/html.test.ts`

**Modify:** none

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/render.ts`, `packages/contracts/src/fixtures-v2.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T039`):

1. `pnpm --filter @plotlume/render test src/exports/html.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/exports/html.ts packages/render/src/exports/html.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`toHtmlDocument(spec, options)` returns a complete HTML document: the inline SVG from `renderChart` plus the data as a table inside `<details>`.

## Context

Module render-exports (`packages/render/src/exports/`). All 46 renderers exist (phases 1-4). This card adds one export function and its test; seam S001 later re-exports it from the package entry. Inside this module, import `renderChart` from `../render.js` and helpers from `../kernel/index.js`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `toHtmlDocument`: a standalone HTML page with the inline SVG and an accessible data table. */
export type ToHtmlDocument = (spec: unknown, options?: HtmlExportOptions) => string;

export interface HtmlExportOptions extends RenderOptions {
  /** `lang` attribute of the document. Default 'en'. */
  readonly lang?: string;
}
```

Kernel helpers this card uses:

```ts
// packages/render/src/kernel/format.ts
export function createFormatter(format?: FormatOptions): Formatter;

// packages/render/src/kernel/svg.ts
export function escapeXml(value: string): string;
```

## Current state

`packages/render/src/exports/` does not exist yet; creating the file creates the folder.

## Steps

1. Create `packages/render/src/exports/html.ts` with exactly this content:

```ts
import { CHART_CATALOG } from '@plotlume/contracts/chart-catalog';
import type { HtmlExportOptions, ToHtmlDocument } from '@plotlume/contracts/render-api';

import { createFormatter, escapeXml } from '../kernel/index.js';
import { renderChart } from '../render.js';

/** Standalone HTML page: inline SVG chart plus the data as an accessible table in <details>. */
export const toHtmlDocument: ToHtmlDocument = (spec: unknown, options: HtmlExportOptions = {}) => {
  const { lang = 'en', ...renderOptions } = options;
  const result = renderChart(spec, renderOptions);
  const parsed = spec as {
    title: string;
    description: string;
    data: Record<string, unknown>[];
    format?: Parameters<typeof createFormatter>[0];
  };
  const fmt = createFormatter(parsed.format);
  const columns: string[] = [];
  for (const row of parsed.data)
    for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  const head = columns.map((key) => `<th scope="col">${escapeXml(key)}</th>`).join('');
  const body = parsed.data
    .map(
      (row) =>
        `<tr>${columns.map((key) => `<td>${escapeXml(fmt.label((row[key] ?? null) as never))}</td>`).join('')}</tr>`,
    )
    .join('');
  const background =
    result.svg.match(/<rect width="\d+" height="\d+" fill="([^"]+)"/)?.[1] ?? '#ffffff';
  return [
    '<!doctype html>',
    `<html lang="${escapeXml(lang)}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeXml(parsed.title)}</title>`,
    `<meta name="description" content="${escapeXml(parsed.description)}">`,
    `<meta name="generator" content="Plotlume ${CHART_CATALOG[result.type].label}">`,
    `<style>body{margin:0;background:${background};font-family:system-ui,sans-serif}figure{margin:0 auto;max-width:${result.width}px}svg{width:100%;height:auto;display:block}details{padding:8px 16px;font-size:13px}table{border-collapse:collapse}th,td{padding:4px 12px 4px 0;text-align:left}</style>`,
    '</head>',
    '<body>',
    `<figure>${result.svg}<details><summary>Data</summary><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></details></figure>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
};
```

2. Create `packages/render/src/exports/html.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { RenderError } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toHtmlDocument } from './html.js';

describe('toHtmlDocument', () => {
  it('wraps the chart svg and a data table in a standalone page', () => {
    const html = toHtmlDocument(FIXTURES_V2.column.spec, { lang: 'de' });
    expect(html.startsWith('<!doctype html>\n<html lang="de">')).toBe(true);
    expect(html).toContain('<title>Visits by channel</title>');
    expect(html).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(html).toContain('<th scope="col">channel</th>');
    expect(html).toContain('<td>Search</td><td>48</td>');
  });

  it('passes render options through and rejects invalid specs', () => {
    const html = toHtmlDocument(FIXTURES_V2.line.spec, { theme: 'dark', width: 800 });
    expect(html).toContain('viewBox="0 0 800 400"');
    expect(html).toContain('background:#181b1e');
    expect(() => toHtmlDocument({ version: '2' })).toThrow(RenderError);
  });
});
```

3. Run `pnpm exec prettier --write packages/render/src/exports/html.ts`.

4. Run `pnpm exec prettier --write packages/render/src/exports/html.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the function under test is called as in "wraps the chart svg and a data table in a standalone page" THE SYSTEM SHALL return exactly what the test asserts. (test: "wraps the chart svg and a data table in a standalone page")
- WHEN the function under test is called as in "passes render options through and rejects invalid specs" THE SYSTEM SHALL return exactly what the test asserts. (test: "passes render options through and rejects invalid specs")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T039`.
The last line must be `GATE PASS T039`. On `GATE FAIL T039 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit `packages/render/src/index.ts`; seam S001 wires the export.

## Done when

- `verify.ps1 -Card T039` prints `GATE PASS T039`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T039: Export a chart as a standalone HTML page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
