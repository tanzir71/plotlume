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
