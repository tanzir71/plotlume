# T047: Bundle the embed as one script for static sites

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T047 (build), phase 6 |
| Depends on | S002 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R9 |

**Create:** `packages/embed/scripts/bundle.ts`

**Modify:** none

**Read only:** `packages/embed/package.json`, `packages/embed/src/index.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T047`):

1. `pnpm --filter @plotlume/embed bundle` -> exit 0, output contains `Bundle: dist/plotlume-chart.js`
2. `pnpm exec prettier --check packages/embed/scripts/bundle.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`pnpm --filter @plotlume/embed bundle` writes `packages/embed/dist/plotlume-chart.js`: one minified ES module that registers `<plotlume-chart>`, about 340 KB (115 KB gzip).

## Context

Module embed-bundle. The `bundle` script already exists in `packages/embed/package.json` (`pnpm --filter @plotlume/render build && node scripts/bundle.ts`). esbuild 0.28.1 is a dev dependency. The plugin in this file keeps only the English zod locale, which removes about 190 KB.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** File name of the script-tag bundle in `packages/embed/dist/`. */
export const EMBED_BUNDLE_FILE = 'plotlume-chart.js';
```

## Current state

`packages/embed/scripts/` does not exist yet; creating the file creates the folder.

## Steps

1. Create `packages/embed/scripts/bundle.ts` with exactly this content:

```ts
// Builds dist/plotlume-chart.js: one self-contained ES module that registers <plotlume-chart>.
// Run with: pnpm --filter @plotlume/embed bundle
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { build, type Plugin } from 'esbuild';

import { EMBED_BUNDLE_FILE } from '@plotlume/contracts/render-api';

// zod bundles every error-message locale; the embed only needs English.
const englishOnlyZod: Plugin = {
  name: 'zod-english-only',
  setup(context) {
    context.onLoad({ filter: /[\\/]zod[\\/].*[\\/]locales[\\/]index\.js$/ }, () => ({
      contents: "export { default as en } from './en.js';",
      loader: 'js',
    }));
  },
};

const entry = fileURLToPath(new URL('../src/index.ts', import.meta.url));
const outfile = fileURLToPath(new URL(`../dist/${EMBED_BUNDLE_FILE}`, import.meta.url));

await build({
  entryPoints: [entry],
  outfile,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  plugins: [englishOnlyZod],
});

const kilobytes = Math.round(statSync(outfile).size / 1024);
console.log(`Bundle: dist/${EMBED_BUNDLE_FILE} ${kilobytes} KB`);
```

2. Run `pnpm exec prettier --write packages/embed/scripts/bundle.ts`.

3. Run the gate (see Verify).

## Acceptance criteria

- WHEN the bundle command runs THE SYSTEM SHALL print "Bundle: dist/plotlume-chart.js" and its size. (test: "bundle command output")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T047`.
The last line must be `GATE PASS T047`. On `GATE FAIL T047 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.

## Done when

- `verify.ps1 -Card T047` prints `GATE PASS T047`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T047: Bundle the embed as one script for static sites
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
