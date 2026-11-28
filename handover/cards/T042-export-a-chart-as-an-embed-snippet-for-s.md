# T042: Export a chart as an embed snippet for static pages

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T042 (build), phase 5 |
| Depends on | T041 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R4 |

**Create:** `packages/render/src/exports/embed-snippet.ts`, `packages/render/src/exports/embed-snippet.test.ts`

**Modify:** none

**Read only:** `packages/render/src/kernel/index.ts`, `packages/render/src/render.ts`, `packages/contracts/src/fixtures-v2.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T042`):

1. `pnpm --filter @plotlume/render test src/exports/embed-snippet.test.ts` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/render typecheck` -> exit 0
3. `pnpm exec prettier --check packages/render/src/exports/embed-snippet.ts packages/render/src/exports/embed-snippet.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`toEmbedSnippet(spec, options)` returns the HTML a GitHub Pages site needs: the module script tag and a `<plotlume-chart>` holding the spec as inline JSON.

## Context

Module render-exports (`packages/render/src/exports/`). All 46 renderers exist (phases 1-4). This card adds one export function and its test; seam S001 later re-exports it from the package entry. Inside this module, import `renderChart` from `../render.js` and helpers from `../kernel/index.js`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `toEmbedSnippet`: HTML that renders the chart on any static page (GitHub Pages, docs, blogs). */
export type ToEmbedSnippet = (spec: unknown, options?: EmbedSnippetOptions) => string;

export interface EmbedSnippetOptions {
  /** Script URL of the bundle. Default DEFAULT_EMBED_SCRIPT_URL. */
  readonly scriptUrl?: string;
  readonly theme?: ThemeMode;
  readonly height?: number;
}

/** Default script URL used in embed snippets (the npm package served by jsDelivr). */
export const DEFAULT_EMBED_SCRIPT_URL =
  'https://cdn.jsdelivr.net/npm/@plotlume/embed/dist/plotlume-chart.js';

export const EMBED_ELEMENT_NAME = 'plotlume-chart';
```

Kernel helpers this card uses:

```ts
// packages/render/src/kernel/svg.ts
export function escapeXml(value: string): string;
```

## Current state

`packages/render/src/exports/` contains the export files of earlier cards. `packages/render/src/exports/embed-snippet.ts` does not exist yet.

## Steps

1. Create `packages/render/src/exports/embed-snippet.ts` with exactly this content:

```ts
import {
  DEFAULT_EMBED_SCRIPT_URL,
  EMBED_ELEMENT_NAME,
  RenderError,
  type EmbedSnippetOptions,
  type ToEmbedSnippet,
} from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

import { escapeXml } from '../kernel/index.js';

/** HTML for any static page: the module script plus <plotlume-chart> holding the spec as inline JSON. */
export const toEmbedSnippet: ToEmbedSnippet = (
  input: unknown,
  options: EmbedSnippetOptions = {},
) => {
  const parsed = chartSpecV2Schema.safeParse(input);
  if (!parsed.success) throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  const json = JSON.stringify(parsed.data).replaceAll('<', '\\u003c');
  const attributes = [
    options.theme === undefined ? '' : ` theme="${options.theme}"`,
    options.height === undefined ? '' : ` height="${options.height}"`,
  ].join('');
  return [
    `<script type="module" src="${escapeXml(options.scriptUrl ?? DEFAULT_EMBED_SCRIPT_URL)}"></script>`,
    `<${EMBED_ELEMENT_NAME}${attributes}>`,
    `  <script type="application/json">${json}</script>`,
    `</${EMBED_ELEMENT_NAME}>`,
    '',
  ].join('\n');
};
```

2. Create `packages/render/src/exports/embed-snippet.test.ts` with exactly this content:

```ts
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { DEFAULT_EMBED_SCRIPT_URL } from '@plotlume/contracts/render-api';
import { describe, expect, it } from 'vitest';

import { toEmbedSnippet } from './embed-snippet.js';

describe('toEmbedSnippet', () => {
  it('writes the module script and the element with inline JSON', () => {
    const html = toEmbedSnippet(FIXTURES_V2.pie.spec);
    const lines = html.split('\n');
    expect(lines[0]).toBe(`<script type="module" src="${DEFAULT_EMBED_SCRIPT_URL}"></script>`);
    expect(lines[1]).toBe('<plotlume-chart>');
    expect(
      JSON.parse(
        lines[2]!.trim().replace('<script type="application/json">', '').replace('</script>', ''),
      ),
    ).toEqual(FIXTURES_V2.pie.spec);
    expect(lines[3]).toBe('</plotlume-chart>');
  });

  it('applies options and escapes < inside the JSON', () => {
    const spec = { ...FIXTURES_V2.pie.spec, title: 'A </script> title' };
    const html = toEmbedSnippet(spec, {
      scriptUrl: './plotlume-chart.js',
      theme: 'dark',
      height: 320,
    });
    expect(html).toContain('<script type="module" src="./plotlume-chart.js"></script>');
    expect(html).toContain('<plotlume-chart theme="dark" height="320">');
    expect(html).toContain('A \\u003c/script> title');
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });
});
```

3. Run `pnpm exec prettier --write packages/render/src/exports/embed-snippet.ts`.

4. Run `pnpm exec prettier --write packages/render/src/exports/embed-snippet.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the function under test is called as in "writes the module script and the element with inline JSON" THE SYSTEM SHALL return exactly what the test asserts. (test: "writes the module script and the element with inline JSON")
- WHEN the function under test is called as in "applies options and escapes < inside the JSON" THE SYSTEM SHALL return exactly what the test asserts. (test: "applies options and escapes < inside the JSON")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T042`.
The last line must be `GATE PASS T042`. On `GATE FAIL T042 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not edit `packages/render/src/index.ts`; seam S001 wires the export.

## Done when

- `verify.ps1 -Card T042` prints `GATE PASS T042`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T042: Export a chart as an embed snippet for static pages
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
