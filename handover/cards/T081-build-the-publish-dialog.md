# T081: Build the publish dialog

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T081 (build), phase 12 |
| Depends on | T080 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R17 |

**Create:** `apps/web/src/publish/PublishDialog.tsx`, `apps/web/src/publish/publish-dialog.css`, `apps/web/src/publish/PublishDialog.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T081`):

1. `pnpm --filter @plotlume/web test src/publish/PublishDialog.test.tsx` -> exit 0, output contains `Tests  5 passed (5)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/publish/PublishDialog.tsx apps/web/src/publish/publish-dialog.css apps/web/src/publish/PublishDialog.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The publish dialog sets who can see the chart and what embeds show, and gives the Website, README, Image URL, Files and Agents outputs. Hosted links are explained until the chart has an id.

## Context

Module web-publish. The studio passes `chartId={null}` because publishing to plotlume.com is not built for v2 charts yet; files and snippets work without it. Seam S008 opens it from the studio.

## Contracts (do not modify)

```ts
// packages/contracts/src/spec-v2.ts
export type ChartSpecV2 = z.infer<typeof chartSpecV2Schema>;
```

```ts
// apps/web/src/components/PortableChart.tsx
/** Renders a v2 spec with the portable SVG renderer. Shows the error message instead of throwing. */
export function PortableChart({
  spec,
  theme,
  width = 560,
  height = 360,
  chrome = 'full',
  idPrefix = 'pc',
}: PortableChartProps);
```

```ts
// apps/web/src/design/ui.tsx
export function Button({
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps);

/** List item with a check (positive), a warning triangle, or a cross (muted). */
export function CheckItem({
  tone = 'positive',
  children,
}: {
  tone?: CheckTone;
  children: ReactNode;
});

export function CheckList({ children, className }: { children: ReactNode; className?: string });

/** Code window: header with file name and copy button, then highlighted, non-wrapping code. */
export function CodeBlock({
  filename,
  code,
  language,
  icon,
  meta,
  copy = true,
  className,
}: CodeBlockProps);

/** Copies `text` to the clipboard; the label turns into "Copied" for two seconds. */
export function CopyButton({
  text,
  label = 'Copy',
  iconOnly = false,
}: {
  text: string;
  label?: string;
  iconOnly?: boolean;
});

/** Modal dialog with a title row, scrolling body and optional footer. Escape and the close button call onClose. */
export function Dialog({
  title,
  subtitle,
  onClose,
  footer,
  width = 760,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  width?: number;
  children: ReactNode;
});

/** Segmented control (Figma "Segment"): one pressed button at a time. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'm',
}: {
  label: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'm' | 's';
});

/** Underlined tabs (Figma "Tab"). The panel is rendered by the caller. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
});

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

```ts
// apps/web/src/publish/exports.ts
/** Alt text: the title followed by the first verified finding. */
export function altText(
  title: string,
  findings: readonly { text: string; status: string }[],
): string;

/** File name stem from a chart title: lowercase words joined by hyphens, at most 48 characters. */
export function chartSlug(title: string): string;

/** Saves one export file through a temporary link. The PNG is drawn from the light SVG first. */
export async function downloadExport(
  file: ExportFile,
  files: readonly ExportFile[],
): Promise<void>;

/** Every downloadable file for a chart. Mermaid is listed only for the types it supports. */
export function exportFiles(spec: ChartSpecV2, slug: string): ExportFile[];

/** Human size of text content in KB, at least 1 KB. */
export function formatSize(content: string): string;

/** iframe snippet for a hosted chart. */
export function iframeSnippet(chartId: string, version: number | 'latest'): string;

/** README markdown with light and dark SVGs committed next to it. */
export function readmeSnippet(slug: string, alt: string): string;

/** Web component snippet that loads a committed spec file. */
export function webComponentSnippet(slug: string): string;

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
```

## Current state

- `apps/web/src/publish/PublishDialog.tsx` does not exist yet.
- `apps/web/src/publish/publish-dialog.css` does not exist yet.
- `apps/web/src/publish/PublishDialog.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/publish/PublishDialog.tsx` with exactly this content:

```tsx
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import {
  Check,
  Code,
  Download,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  TriangleAlert,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { PortableChart } from '../components/PortableChart';
import {
  Button,
  CheckItem,
  CheckList,
  CodeBlock,
  CopyButton,
  Dialog,
  Segmented,
  Tabs,
  Tag,
} from '../design/ui';
import {
  altText,
  chartSlug,
  downloadExport,
  exportFiles,
  formatSize,
  iframeSnippet,
  readmeSnippet,
  webComponentSnippet,
  type ExportFile,
} from './exports';
import './publish-dialog.css';

type PublishTab = 'website' | 'readme' | 'image' | 'files' | 'agents';
type Access = 'private' | 'unlisted' | 'public';

const ACCESS_HELP: Readonly<Record<Access, string>> = {
  private: 'Only your workspace can view it. Embeds show a sign-in prompt.',
  unlisted: 'Anyone with the link can view. Not indexed by search engines.',
  public: 'Listed in your public gallery and indexed by search engines.',
};

const FILE_ICONS: Readonly<Record<ExportFile['kind'], typeof FileText>> = {
  svg: ImageIcon,
  'svg-dark': ImageIcon,
  png: ImageIcon,
  html: Globe,
  spec: Code,
  mermaid: FileText,
};

export interface PublishDialogProps {
  spec: ChartSpecV2;
  title: string;
  version: number;
  findings: readonly { text: string; status: string }[];
  /** Hosted chart id; null until the chart has a plotlume.com link. */
  chartId: string | null;
  onClose: () => void;
}

/** Publish chart: snippets for websites and READMEs, hosted links and every export file. */
export function PublishDialog({
  spec,
  title,
  version,
  findings,
  chartId,
  onClose,
}: PublishDialogProps) {
  const [tab, setTab] = useState<PublishTab>('website');
  const [access, setAccess] = useState<Access>('unlisted');
  const [pinned, setPinned] = useState<'version' | 'latest'>('version');
  const [embed, setEmbed] = useState<'component' | 'iframe'>('component');
  const slug = chartSlug(title);
  const files = useMemo(() => exportFiles(spec, slug), [spec, slug]);
  const readme = readmeSnippet(slug, altText(spec.title, findings));
  const svgs = files.filter((file) => file.kind === 'svg' || file.kind === 'svg-dark');
  const websiteCode =
    embed === 'component'
      ? webComponentSnippet(slug)
      : chartId
        ? iframeSnippet(chartId, pinned === 'version' ? version : 'latest')
        : null;
  const hosted = (
    <div className="pb-note" role="note">
      <TriangleAlert size={15} aria-hidden="true" />
      <p className="pl-body-s">
        Hosted links appear once the chart is published to plotlume.com. Until then, use files: they
        work everywhere.
      </p>
    </div>
  );
  const footers: Record<PublishTab, ReactNode> = {
    website: (
      <>
        <span className="pl-body-s pl-muted pb-foot-note">
          <EyeOff size={14} aria-hidden="true" /> Embeds never track your readers.
        </span>
        {websiteCode ? <CopyButton text={websiteCode} label="Copy snippet" /> : null}
      </>
    ),
    readme: (
      <>
        <span className="pl-body-s pl-muted pb-foot-note">
          <Check size={14} aria-hidden="true" /> Alt text comes from verified findings.
        </span>
        <Button
          variant="secondary"
          onClick={() => void Promise.all(svgs.map((file) => downloadExport(file, files)))}
        >
          Download SVGs
        </Button>
        <CopyButton text={readme} label="Copy markdown" />
      </>
    ),
    image: null,
    files: (
      <>
        <span className="pl-body-s pl-muted pb-foot-note">{`${files.length} files`}</span>
        <Button
          icon={<Download size={15} aria-hidden="true" />}
          onClick={() =>
            void files.reduce(
              (chain, file) => chain.then(() => downloadExport(file, files)),
              Promise.resolve(),
            )
          }
        >
          Download all
        </Button>
      </>
    ),
    agents: null,
  };
  return (
    <Dialog
      title="Publish chart"
      subtitle={`${title} · v${version}`}
      onClose={onClose}
      width={760}
      footer={footers[tab]}
    >
      <div className="pb-settings">
        <div>
          <p className="pl-label-s pl-muted">Who can see it</p>
          <Segmented
            label="Who can see it"
            value={access}
            onChange={setAccess}
            options={[
              { value: 'private', label: 'Private' },
              { value: 'unlisted', label: 'Unlisted link' },
              { value: 'public', label: 'Public' },
            ]}
          />
          <p className="pl-body-s pl-muted">{ACCESS_HELP[access]}</p>
        </div>
        <div>
          <p className="pl-label-s pl-muted">Embeds show</p>
          <Segmented
            label="Embeds show"
            value={pinned}
            onChange={setPinned}
            options={[
              { value: 'version', label: `This version (v${version})` },
              { value: 'latest', label: 'Always latest' },
            ]}
          />
          <p className="pl-body-s pl-muted">
            {pinned === 'version'
              ? 'Pinned embeds never change under readers.'
              : 'Embeds update when you publish a new version.'}
          </p>
        </div>
      </div>
      <Tabs
        label="Destination"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'website', label: 'Website' },
          { value: 'readme', label: 'README' },
          { value: 'image', label: 'Image URL' },
          { value: 'files', label: 'Files' },
          { value: 'agents', label: 'Agents' },
        ]}
      />
      <div className="pb-panel">
        {tab === 'website' ? (
          <>
            <div className="pb-row">
              <Segmented
                label="Embed type"
                size="s"
                value={embed}
                onChange={setEmbed}
                options={[
                  { value: 'component', label: 'Web component' },
                  { value: 'iframe', label: 'iframe' },
                ]}
              />
              <span className="pl-body-s pl-muted">
                {embed === 'component'
                  ? 'Recommended for GitHub Pages and static sites'
                  : 'For sites that block scripts'}
              </span>
            </div>
            {websiteCode ? (
              <CodeBlock filename="index.html" language="html" code={websiteCode} copy={false} />
            ) : (
              hosted
            )}
            <CheckList className="pb-checks">
              <CheckItem>Spec file, no API key in the page</CheckItem>
              <CheckItem>Keyboard and screen-reader ready</CheckItem>
              <CheckItem>Inherits the page’s theme</CheckItem>
            </CheckList>
          </>
        ) : tab === 'readme' ? (
          <>
            <div className="pb-previews">
              {(['light', 'dark'] as const).map((theme) => (
                <figure key={theme} className="pb-preview" data-theme={theme}>
                  <PortableChart
                    spec={spec}
                    theme={theme}
                    width={320}
                    height={180}
                    chrome="plot"
                    idPrefix={`readme-${theme}`}
                  />
                  <figcaption className="pl-mono-s pl-faint">
                    {theme === 'light' ? `${slug}.svg · light` : `${slug}.dark.svg · dark`}
                  </figcaption>
                </figure>
              ))}
            </div>
            <CodeBlock filename="README.md" language="html" code={readme} copy={false} />
            <div className="pb-note" role="note">
              <TriangleAlert size={15} aria-hidden="true" />
              <p className="pl-body-s">
                Commit both SVGs next to the README. GitHub serves them through its image proxy,
                with no Plotlume request.
              </p>
            </div>
          </>
        ) : tab === 'image' ? (
          chartId ? (
            <CodeBlock
              filename="image URLs"
              language="text"
              code={`https://plotlume.com/c/${chartId}/v${version}.svg\nhttps://plotlume.com/c/${chartId}/v${version}.dark.svg`}
            />
          ) : (
            hosted
          )
        ) : tab === 'files' ? (
          <>
            <ul className="pb-files">
              {files.map((file) => {
                const Icon = FILE_ICONS[file.kind];
                return (
                  <li key={file.name}>
                    <span className="pb-file-icon">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="pb-file-name">
                      <span className="pl-mono-m">{file.name}</span>
                      {file.warning ? <Tag tone="warning">{file.warning}</Tag> : null}
                      <span className="pl-body-s pl-muted">{file.description}</span>
                    </span>
                    <span className="pl-mono-s pl-faint">
                      {file.content === null ? '2×' : formatSize(file.content)}
                    </span>
                    <button
                      type="button"
                      className="pl-icon-btn"
                      aria-label={`Download ${file.name}`}
                      onClick={() => void downloadExport(file, files)}
                    >
                      <Download size={15} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="pl-body-s pl-muted">
              Files are yours. They render with @plotlume/embed or any SVG viewer, with no Plotlume
              account.
            </p>
          </>
        ) : (
          <>
            <p className="pl-body-m">
              Agents connected over MCP can read this chart with <code>get_chart</code> and export
              it with <code>export_chart</code>. <Tag tone="brand">Preview</Tag>
            </p>
            <CodeBlock
              filename="prompt"
              language="text"
              code={`Use plotlume get_chart for “${title}” and add the SVG to README.md with its alt text.`}
            />
          </>
        )}
      </div>
    </Dialog>
  );
}
```

2. Create `apps/web/src/publish/publish-dialog.css` with exactly this content:

```css
.pb-settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 20px;
}
.pb-settings p {
  margin: 0 0 8px;
}
.pb-settings .pl-segment + p {
  margin: 8px 0 0;
}
.pb-panel {
  display: grid;
  gap: 16px;
  padding-top: 20px;
}
.pb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.pb-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
}
.pb-note {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-sunken);
}
.pb-note svg {
  flex: none;
  margin-top: 2px;
  color: var(--pl-warning);
}
.pb-note p {
  margin: 0;
}
.pb-previews {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.pb-preview {
  margin: 0;
}
.pb-preview .portable-chart {
  padding: 8px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
}
.pb-preview .portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}
.pb-preview figcaption {
  margin-top: 6px;
}
.pb-files {
  margin: 0;
  padding: 0;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-lg);
  list-style: none;
}
.pb-files li {
  display: grid;
  grid-template-columns: 32px 1fr auto auto;
  gap: 12px;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid var(--pl-border);
}
.pb-files li:last-child {
  border-bottom: 0;
}
.pb-file-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--pl-radius-sm);
  background: var(--pl-sunken);
}
.pb-file-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
}
.pb-file-name .pl-body-s {
  flex-basis: 100%;
}
.pb-foot-note {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

@media (max-width: 760px) {
  .pb-settings,
  .pb-previews {
    grid-template-columns: 1fr;
  }
}
```

3. Create `apps/web/src/publish/PublishDialog.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SIGNUPS_FINDINGS, SIGNUPS_SPEC } from '../design/samples';
import { renderPage } from '../design/test-utils';
import { PublishDialog } from './PublishDialog';

const findings = SIGNUPS_FINDINGS.map((finding) => ({ ...finding, status: 'verified' }));

function renderDialog(chartId: string | null = null) {
  const onClose = vi.fn();
  renderPage(
    <PublishDialog
      spec={SIGNUPS_SPEC}
      title="Weekly signups"
      version={3}
      findings={findings}
      chartId={chartId}
      onClose={onClose}
    />,
  );
  return onClose;
}

describe('PublishDialog', () => {
  it('starts on the website snippet with the web component', () => {
    renderDialog();
    expect(screen.getByRole('dialog').textContent).toContain('Weekly signups · v3');
    expect(screen.getByRole('figure').textContent).toContain('charts/weekly-signups.plot.json');
    expect(screen.getByRole('button', { name: 'Copy snippet' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Public' }));
    expect(screen.getByText(/indexed by search engines\./)).toBeTruthy();
  });

  it('explains hosted links before the chart has an id', () => {
    renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'iframe' }));
    expect(screen.getByRole('note').textContent).toContain(
      'Hosted links appear once the chart is published',
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Image URL' }));
    expect(screen.getByRole('note')).toBeTruthy();
  });

  it('uses the hosted id for iframes and image URLs', () => {
    renderDialog('7xk9');
    fireEvent.click(screen.getByRole('button', { name: 'iframe' }));
    expect(screen.getByRole('figure').textContent).toContain('https://plotlume.com/e/7xk9?v=3');
    fireEvent.click(screen.getByRole('button', { name: 'Always latest' }));
    expect(screen.getByRole('figure').textContent).toContain('https://plotlume.com/e/7xk9"');
    fireEvent.click(screen.getByRole('tab', { name: 'Image URL' }));
    expect(screen.getByRole('figure').textContent).toContain('https://plotlume.com/c/7xk9/v3.svg');
  });

  it('shows README previews and the file list', () => {
    const { container } = renderPage(
      <PublishDialog
        spec={SIGNUPS_SPEC}
        title="Weekly signups"
        version={3}
        findings={findings}
        chartId={null}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'README' }));
    expect(container.querySelectorAll('.pb-preview svg')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Copy markdown' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Files' }));
    expect(screen.getAllByRole('button', { name: /^Download weekly-signups\./ })).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Download all' })).toBeTruthy();
  });

  it('closes with Escape', () => {
    const onClose = renderDialog();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/publish/PublishDialog.tsx apps/web/src/publish/publish-dialog.css apps/web/src/publish/PublishDialog.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "starts on the website snippet with the web component" is exercised THE SYSTEM SHALL do what that test asserts. (test: "starts on the website snippet with the web component")
- WHEN the behaviour in "explains hosted links before the chart has an id" is exercised THE SYSTEM SHALL do what that test asserts. (test: "explains hosted links before the chart has an id")
- WHEN the behaviour in "uses the hosted id for iframes and image URLs" is exercised THE SYSTEM SHALL do what that test asserts. (test: "uses the hosted id for iframes and image URLs")
- WHEN the behaviour in "shows README previews and the file list" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows README previews and the file list")
- WHEN the behaviour in "closes with Escape" is exercised THE SYSTEM SHALL do what that test asserts. (test: "closes with Escape")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T081`.
The last line must be `GATE PASS T081`. On `GATE FAIL T081 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T081` prints `GATE PASS T081`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T081: Build the publish dialog
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
