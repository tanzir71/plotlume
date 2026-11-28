# T045: Build the static chart gallery

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T045 (build), phase 5 |
| Depends on | S001 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R7 |

**Create:** `packages/render/scripts/build-gallery.ts`

**Modify:** none

**Read only:** `packages/render/package.json`, `packages/render/src/index.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T045`):

1. `pnpm --filter @plotlume/render gallery` -> exit 0, output contains `Gallery: 46 charts written to dist/gallery`
2. `pnpm exec prettier --check packages/render/scripts/build-gallery.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`pnpm --filter @plotlume/render gallery` builds the package and writes `dist/gallery/index.html` (light), `dark.html` and `svg/<type>.svg` for all 46 types; it exits with code 1 when any catalog type has no renderer.

## Context

Module render-gallery. The `gallery` script already exists in `packages/render/package.json` (`pnpm build && node scripts/build-gallery.ts`); it runs this file with Node type stripping. The script imports the built package from `../dist/index.js`. The output folder can be published on GitHub Pages as is.

## Contracts (do not modify)

```ts
// packages/render/package.json (scripts, read only)
"gallery": "pnpm build && node scripts/build-gallery.ts"
```

## Current state

`packages/render/scripts/` does not exist yet; creating the file creates the folder.

## Steps

1. Create `packages/render/scripts/build-gallery.ts` with exactly this content:

```ts
// Builds dist/gallery: one page per theme with every chart type, plus one SVG file per type.
// Run with: pnpm --filter @plotlume/render gallery
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
} from '@plotlume/contracts/chart-catalog';
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { PALETTES } from '@plotlume/contracts/palette';

import { renderChart, supportedTypes } from '../dist/index.js';

const out = fileURLToPath(new URL('../dist/gallery/', import.meta.url));
mkdirSync(path.join(out, 'svg'), { recursive: true });

const missing = CHART_TYPES_V2.filter((type) => !supportedTypes().includes(type));
if (missing.length > 0) {
  console.error(`Gallery: missing renderers for ${missing.join(', ')}`);
  process.exit(1);
}

for (const mode of ['light', 'dark'] as const) {
  const palette = PALETTES[mode];
  const sections = CHART_FAMILIES.map((family) => {
    const cards = CHART_TYPES_V2.filter((type) => CHART_CATALOG[type].family === family).map(
      (type) => {
        const { svg } = renderChart(FIXTURES_V2[type].spec, {
          theme: mode,
          width: 560,
          height: 360,
          idPrefix: `g-${type}`,
        });
        if (mode === 'light') writeFileSync(path.join(out, 'svg', `${type}.svg`), svg);
        return `<article><h3>${CHART_CATALOG[type].label}</h3><p>${CHART_CATALOG[type].useWhen}</p>${svg}</article>`;
      },
    );
    return `<section><h2>${CHART_FAMILY_LABELS[family]}</h2><div class="grid">${cards.join('')}</div></section>`;
  });
  const other = mode === 'light' ? 'dark.html' : 'index.html';
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>Plotlume chart gallery</title>',
    `<style>body{margin:0;padding:32px;background:${palette.background};color:${palette.text};font-family:system-ui,sans-serif}`,
    `a{color:${palette.focus}}h2{font-size:20px;margin:40px 0 16px}h3{font-size:14px;margin:0 0 4px}p{margin:0 0 12px;color:${palette.textSecondary};font-size:13px}`,
    `.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:24px}article{border:1px solid ${palette.grid};border-radius:12px;padding:16px}svg{width:100%;height:auto}</style>`,
    '</head>',
    `<body><h1>Plotlume chart gallery</h1><p>${CHART_TYPES_V2.length} chart types, rendered by @plotlume/render. <a href="${other}">Switch theme</a></p>${sections.join('')}</body>`,
    '</html>',
    '',
  ].join('\n');
  writeFileSync(path.join(out, mode === 'light' ? 'index.html' : 'dark.html'), html);
}
console.log(`Gallery: ${CHART_TYPES_V2.length} charts written to dist/gallery`);
```

2. Run `pnpm exec prettier --write packages/render/scripts/build-gallery.ts`.

3. Run the gate (see Verify).

## Acceptance criteria

- WHEN the gallery command runs THE SYSTEM SHALL print "Gallery: 46 charts written to dist/gallery". (test: "gallery command output")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T045`.
The last line must be `GATE PASS T045`. On `GATE FAIL T045 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not add the script to `tsconfig.json`; it runs with Node type stripping.

## Done when

- `verify.ps1 -Card T045` prints `GATE PASS T045`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T045: Build the static chart gallery
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
