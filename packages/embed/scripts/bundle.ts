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
