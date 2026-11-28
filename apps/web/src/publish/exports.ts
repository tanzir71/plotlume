import { DEFAULT_EMBED_SCRIPT_URL } from '@plotlume/contracts/render-api';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { renderChart, toCanonicalJson, toHtmlDocument, toMermaid } from '@plotlume/render';

export const EXPORT_WIDTH = 960;
export const EXPORT_HEIGHT = 540;

export type ExportKind = 'svg' | 'svg-dark' | 'png' | 'html' | 'spec' | 'mermaid';

export interface ExportFile {
  readonly kind: ExportKind;
  readonly name: string;
  readonly description: string;
  readonly mime: string;
  /** Text content; null for the PNG, which is rasterized in the browser on download. */
  readonly content: string | null;
  /** Shown as a warning tag next to the file name. */
  readonly warning?: string;
}

/** File name stem from a chart title: lowercase words joined by hyphens, at most 48 characters. */
export function chartSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || 'chart';
}

/** Every downloadable file for a chart. Mermaid is listed only for the types it supports. */
export function exportFiles(spec: ChartSpecV2, slug: string): ExportFile[] {
  const size = { width: EXPORT_WIDTH, height: EXPORT_HEIGHT };
  const files: ExportFile[] = [
    {
      kind: 'svg',
      name: `${slug}.svg`,
      description: 'Vector, light theme',
      mime: 'image/svg+xml',
      content: renderChart(spec, { ...size, theme: 'light' }).svg,
    },
    {
      kind: 'svg-dark',
      name: `${slug}.dark.svg`,
      description: 'Vector, dark theme',
      mime: 'image/svg+xml',
      content: renderChart(spec, { ...size, theme: 'dark' }).svg,
    },
    {
      kind: 'png',
      name: `${slug}.png`,
      description: '2× raster for Slack, email and slides',
      mime: 'image/png',
      content: null,
    },
    {
      kind: 'html',
      name: `${slug}.html`,
      description: 'Standalone page, zero dependencies',
      mime: 'text/html',
      content: toHtmlDocument(spec, size),
    },
    {
      kind: 'spec',
      name: `${slug}.plot.json`,
      description: 'Open spec with data. Re-render anywhere',
      mime: 'application/json',
      content: toCanonicalJson(spec),
    },
  ];
  const mermaid = toMermaid(spec);
  if (mermaid !== null) {
    files.push({
      kind: 'mermaid',
      name: `${slug}.mmd`,
      description: 'Mermaid chart for native GitHub rendering',
      mime: 'text/plain',
      content: mermaid,
      ...(spec.annotations?.length || spec.references?.length
        ? { warning: 'Drops annotations' }
        : {}),
    });
  }
  return files;
}

/** Human size of text content in KB, at least 1 KB. */
export function formatSize(content: string): string {
  const bytes = new TextEncoder().encode(content).length;
  return `${Math.max(1, Math.round(bytes / 1_024))} KB`;
}

/** Web component snippet that loads a committed spec file. */
export function webComponentSnippet(slug: string): string {
  return `<script type="module" src="${DEFAULT_EMBED_SCRIPT_URL}"></script>\n<plotlume-chart src="charts/${slug}.plot.json" theme="auto"></plotlume-chart>`;
}

/** iframe snippet for a hosted chart. */
export function iframeSnippet(chartId: string, version: number | 'latest'): string {
  const suffix = version === 'latest' ? '' : `?v=${version}`;
  return `<iframe src="https://plotlume.com/e/${chartId}${suffix}" title="Plotlume chart" loading="lazy" style="width:100%;height:440px;border:0"></iframe>`;
}

/** README markdown with light and dark SVGs committed next to it. */
export function readmeSnippet(slug: string, alt: string): string {
  return `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="charts/${slug}.dark.svg">\n  <img src="charts/${slug}.svg" alt="${alt.replaceAll('"', '&quot;')}">\n</picture>`;
}

/** Alt text: the title followed by the first verified finding. */
export function altText(
  title: string,
  findings: readonly { text: string; status: string }[],
): string {
  const first = findings.find((finding) => finding.status === 'verified');
  return first ? `${title}. ${first.text}` : title;
}

async function pngBlob(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_WIDTH * 2;
    canvas.height = EXPORT_HEIGHT * 2;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))),
        'image/png',
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Saves one export file through a temporary link. The PNG is drawn from the light SVG first. */
export async function downloadExport(
  file: ExportFile,
  files: readonly ExportFile[],
): Promise<void> {
  const svg = files.find((candidate) => candidate.kind === 'svg')?.content ?? '';
  const blob =
    file.content === null ? await pngBlob(svg) : new Blob([file.content], { type: file.mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
