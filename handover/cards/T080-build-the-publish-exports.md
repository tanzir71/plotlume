# T080: Build the publish exports

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T080 (build), phase 12 |
| Depends on | C11 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R17 |

**Create:** `apps/web/src/publish/exports.ts`, `apps/web/src/publish/exports.test.ts`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T080`):

1. `pnpm --filter @plotlume/web test src/publish/exports.test.ts` -> exit 0, output contains `Tests  4 passed (4)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/publish/exports.ts apps/web/src/publish/exports.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`exportFiles` lists the SVG (light and dark), PNG, HTML, spec and Mermaid files for a chart, and the snippet helpers write the web component, iframe and README markup.

## Context

Module web-publish. Uses `renderChart`, `toHtmlDocument`, `toCanonicalJson` and `toMermaid`. The PNG is drawn from the light SVG on a canvas only when downloaded.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** Default script URL used in embed snippets (the npm package served by jsDelivr). */
export const DEFAULT_EMBED_SCRIPT_URL = = …;

/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

/** `toCanonicalJson`: the validated spec as JSON with object keys sorted, two-space indent, trailing newline. */
export type ToCanonicalJson = (spec: unknown) => string;

/** `toHtmlDocument`: a standalone HTML page with the inline SVG and an accessible data table. */
export type ToHtmlDocument = (spec: unknown, options?: HtmlExportOptions) => string;

/** `toMermaid`: Mermaid source for line, multi-line, column, bar, pie and donut; null for other types. */
export type ToMermaid = (spec: unknown) => string | null;
```

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

## Current state

- `apps/web/src/publish/exports.ts` does not exist yet.
- `apps/web/src/publish/exports.test.ts` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/publish/exports.ts` with exactly this content:

```ts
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
```

2. Create `apps/web/src/publish/exports.test.ts` with exactly this content:

```ts
import { describe, expect, it } from 'vitest';

import { LATENCY_ROWS, SIGNUPS_FINDINGS, SIGNUPS_SPEC } from '../design/samples';
import {
  altText,
  chartSlug,
  exportFiles,
  formatSize,
  iframeSnippet,
  readmeSnippet,
  webComponentSnippet,
} from './exports';

describe('publish exports', () => {
  it('makes file slugs from titles', () => {
    expect(chartSlug('Weekly signups')).toBe('weekly-signups');
    expect(chartSlug('  p95 latency, by region!  ')).toBe('p95-latency-by-region');
    expect(chartSlug('***')).toBe('chart');
  });

  it('lists six files for a line-like chart and flags dropped annotations', () => {
    const files = exportFiles({ ...SIGNUPS_SPEC, type: 'line' }, 'signups');
    expect(files.map((file) => file.name)).toEqual([
      'signups.svg',
      'signups.dark.svg',
      'signups.png',
      'signups.html',
      'signups.plot.json',
      'signups.mmd',
    ]);
    expect(files[0]!.content).toContain('<svg');
    expect(files[2]!.content).toBeNull();
    expect(files[5]!.warning).toBe('Drops annotations');
  });

  it('skips Mermaid for types it cannot express', () => {
    const files = exportFiles(
      {
        version: '2',
        type: 'treemap',
        title: 'Latency',
        description: 'p95',
        data: [...LATENCY_ROWS],
        encoding: { category: 'region', value: 'p95_ms' },
      },
      'latency',
    );
    expect(files.some((file) => file.kind === 'mermaid')).toBe(false);
  });

  it('writes snippets and alt text', () => {
    expect(webComponentSnippet('signups')).toContain(
      '<plotlume-chart src="charts/signups.plot.json" theme="auto">',
    );
    expect(iframeSnippet('7xk9', 3)).toContain('https://plotlume.com/e/7xk9?v=3');
    expect(iframeSnippet('7xk9', 'latest')).toContain('https://plotlume.com/e/7xk9"');
    const alt = altText(
      'Signups',
      SIGNUPS_FINDINGS.map((finding) => ({ ...finding, status: 'verified' })),
    );
    expect(alt).toBe('Signups. Signups grew 2.8× in 26 weeks, from 412 to 1,168.');
    expect(readmeSnippet('signups', 'A "quoted" title')).toContain(
      'alt="A &quot;quoted&quot; title"',
    );
    expect(formatSize('x'.repeat(3000))).toBe('3 KB');
    expect(formatSize('x')).toBe('1 KB');
  });
});
```

3. Run `pnpm exec prettier --write apps/web/src/publish/exports.ts apps/web/src/publish/exports.test.ts`.

## Acceptance criteria

- WHEN the behaviour in "makes file slugs from titles" is exercised THE SYSTEM SHALL do what that test asserts. (test: "makes file slugs from titles")
- WHEN the behaviour in "lists six files for a line-like chart and flags dropped annotations" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists six files for a line-like chart and flags dropped annotations")
- WHEN the behaviour in "skips Mermaid for types it cannot express" is exercised THE SYSTEM SHALL do what that test asserts. (test: "skips Mermaid for types it cannot express")
- WHEN the behaviour in "writes snippets and alt text" is exercised THE SYSTEM SHALL do what that test asserts. (test: "writes snippets and alt text")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T080`.
The last line must be `GATE PASS T080`. On `GATE FAIL T080 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T080` prints `GATE PASS T080`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T080: Build the publish exports
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
