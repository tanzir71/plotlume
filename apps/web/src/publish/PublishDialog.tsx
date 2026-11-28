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
