import { FileCode, FileText, Terminal } from 'lucide-react';

import { SIGNUPS_ALT_TEXT } from '../design/samples';
import {
  CheckItem,
  CheckList,
  CodeBlock,
  Container,
  SectionHeading,
  Tag,
  type CodeLanguage,
} from '../design/ui';
import './destinations.css';

interface Destination {
  readonly title: string;
  readonly audience: string;
  readonly filename: string;
  readonly language: CodeLanguage;
  readonly code: string;
  readonly points: readonly string[];
  readonly preview?: boolean;
}

export const DESTINATIONS: readonly Destination[] = [
  {
    title: 'Any website',
    audience: 'GitHub Pages, Astro, Hugo, Jekyll or plain HTML.',
    filename: 'index.html',
    language: 'html',
    code: `<script type="module"
  src="https://cdn.jsdelivr.net/npm/@plotlume/embed/dist/plotlume-chart.js"></script>

<plotlume-chart src="charts/signups.plot.json"></plotlume-chart>`,
    points: [
      'Renders from your file, no API call',
      'Tooltips, keyboard focus, data table',
      'Follows the page’s light or dark theme',
    ],
  },
  {
    title: 'GitHub README',
    audience: 'Repos, issues, pull requests and wikis.',
    filename: 'README.md',
    language: 'html',
    code: `<picture>
  <source media="(prefers-color-scheme: dark)"
          srcset="charts/signups.dark.svg">
  <img src="charts/signups.svg"
       alt="${SIGNUPS_ALT_TEXT.slice(0, 44)}…">
</picture>`,
    points: [
      'Static SVG that survives GitHub’s image proxy',
      'Alt text written from verified findings',
      'Light and dark variants',
    ],
  },
  {
    title: 'Builds and CI',
    audience: 'Charts that update when your data does.',
    filename: '.github/workflows/charts.yml',
    language: 'yaml',
    code: `- uses: plotlume/action@v1
  with:
    config: plotlume.yml
    api-key: \${{ secrets.PLOTLUME_API_KEY }}`,
    points: [
      'Runs on push or on a schedule',
      'Unchanged data is a cache hit: 0 credits',
      'Commits SVG and spec, deploys Pages',
    ],
    preview: true,
  },
  {
    title: 'AI agents',
    audience: 'Claude, Cursor, Codex and any MCP client.',
    filename: 'mcp.json',
    language: 'json',
    code: `{
  "mcpServers": {
    "plotlume": { "url": "https://mcp.plotlume.com" }
  }
}`,
    points: [
      'Returns spec, SVG link and findings in one call',
      'Agents can edit and export, not just sketch',
      'Charts stay private until you share them',
    ],
    preview: true,
  },
  {
    title: 'Everywhere else',
    audience: 'Slack, email, slides and notebooks.',
    filename: 'terminal',
    language: 'shell',
    code: 'npx plotlume export signups --svg --png --html --mermaid',
    points: [
      'PNG for chat, email and slides',
      'Standalone HTML with zero dependencies',
      'Mermaid for native GitHub rendering',
    ],
    preview: true,
  },
];

/** "One chart. Every place you publish.": five destinations with the exact line to paste. */
export function Destinations() {
  return (
    <section className="lp-destinations" aria-labelledby="destinations-title">
      <Container>
        <SectionHeading
          id="destinations-title"
          title={'One chart.\nEvery place you publish.'}
          lead="Generate once in the studio, the API or an agent. Then paste the line that fits the destination. Every option below works on static hosting."
        />
        <ol className="lp-destination-list">
          {DESTINATIONS.map((item, i) => (
            <li key={item.title}>
              <div className="lp-destination-name">
                <span className="pl-mono-s pl-faint">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="pl-h3">
                  {item.title} {item.preview ? <Tag tone="brand">Preview</Tag> : null}
                </h3>
                <p className="pl-body-s pl-muted">{item.audience}</p>
              </div>
              <CodeBlock
                filename={item.filename}
                language={item.language}
                code={item.code}
                icon={
                  item.language === 'shell' ? (
                    <Terminal size={13} aria-hidden="true" />
                  ) : item.language === 'html' ? (
                    <FileCode size={13} aria-hidden="true" />
                  ) : (
                    <FileText size={13} aria-hidden="true" />
                  )
                }
              />
              <CheckList>
                {item.points.map((point) => (
                  <CheckItem key={point}>{point}</CheckItem>
                ))}
              </CheckList>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
