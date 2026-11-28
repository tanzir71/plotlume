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
