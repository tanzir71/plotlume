import { toCanonicalJson } from '@plotlume/render';
import { ArrowRight, Code, FileText, GitBranch, Image } from 'lucide-react';
import { useState } from 'react';

import { PortableChart } from '../components/PortableChart';
import { SIGNUPS_ALT_TEXT, SIGNUPS_FINDINGS, SIGNUPS_SPEC } from '../design/samples';
import {
  ButtonLink,
  CodeBlock,
  Container,
  CopyButton,
  FindingItem,
  Segmented,
  Tag,
} from '../design/ui';
import './hero.css';

type HeroTab = 'svg' | 'spec' | 'readme' | 'html';

const README = `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="charts/signups.dark.svg">
  <img src="charts/signups.svg" alt="${SIGNUPS_ALT_TEXT}">
</picture>`;

const HTML = `<script type="module" src="https://cdn.jsdelivr.net/npm/@plotlume/embed/dist/plotlume-chart.js"></script>

<plotlume-chart src="charts/signups.plot.json"></plotlume-chart>`;

const tabs: readonly { value: HeroTab; label: string; icon: typeof Image }[] = [
  { value: 'svg', label: 'signups.svg', icon: Image },
  { value: 'spec', label: 'signups.plot.json', icon: Code },
  { value: 'readme', label: 'README.md', icon: FileText },
  { value: 'html', label: 'index.html', icon: Code },
];

export const RENDERS_IN = [
  'GitHub README',
  'GitHub Pages',
  'Astro',
  'Docusaurus',
  'VitePress',
  'Notion',
  'Slack',
  'Claude',
  'Cursor',
];

/** Landing hero: promise, calls to action and the product window with real files. */
export function Hero() {
  const [tab, setTab] = useState<HeroTab>('svg');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  return (
    <section className="lp-hero" aria-labelledby="hero-title">
      <Container>
        <a
          className="lp-hero-news pl-mono-label"
          href="https://github.com/plotlume/plotlume/tree/main/packages/embed"
        >
          @plotlume/embed is now open source <ArrowRight size={13} aria-hidden="true" />
        </a>
        <h1 id="hero-title" className="pl-display-xl">
          Charts you can commit.
        </h1>
        <div className="lp-hero-row">
          <p className="pl-body-l lp-hero-lead">
            Describe the chart you need. Plotlume writes a validated spec, checks every finding
            against your rows, and hands you files that render anywhere: GitHub Pages, READMEs, docs
            and agents. No iframe, no lock-in.
          </p>
          <div className="lp-hero-ctas">
            <ButtonLink to="/app/studio" icon={<ArrowRight size={16} aria-hidden="true" />}>
              Open the studio
            </ButtonLink>
            <span className="lp-hero-install pl-mono-m">
              <span className="pl-faint">$</span> npm i @plotlume/embed
              <CopyButton text="npm i @plotlume/embed" label="Copy install command" iconOnly />
            </span>
          </div>
        </div>
        <div className="lp-hero-window pl-card" data-tab={tab}>
          <div className="lp-hero-window-bar">
            <div className="lp-hero-files" role="tablist" aria-label="Chart files">
              {tabs.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                >
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <div className="lp-hero-window-tools">
              <Segmented
                label="Chart theme"
                size="s"
                value={theme}
                onChange={setTheme}
                options={[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
              <span className="pl-mono-s pl-faint">v3 · pinned</span>
            </div>
          </div>
          <div className="lp-hero-window-body">
            <div className="lp-hero-file">
              {tab === 'svg' ? (
                <PortableChart
                  spec={SIGNUPS_SPEC}
                  theme={theme}
                  width={680}
                  height={400}
                  idPrefix="hero"
                />
              ) : tab === 'spec' ? (
                <CodeBlock
                  filename="charts/signups.plot.json"
                  language="json"
                  code={toCanonicalJson(SIGNUPS_SPEC)}
                />
              ) : tab === 'readme' ? (
                <CodeBlock filename="README.md" language="html" code={README} />
              ) : (
                <CodeBlock filename="index.html" language="html" code={HTML} />
              )}
            </div>
            <aside className="lp-hero-findings" aria-label="Findings">
              <div className="lp-hero-findings-head">
                <h2 className="pl-label-m">Findings</h2>
                <Tag tone="positive">3 of 3 verified</Tag>
              </div>
              <ol className="lp-hero-findings-list">
                {SIGNUPS_FINDINGS.map((finding, i) => (
                  <FindingItem
                    key={finding.receipt}
                    index={i + 1}
                    text={finding.text}
                    receipt={finding.receipt}
                  />
                ))}
              </ol>
              <div className="lp-hero-alt">
                <p className="pl-eyebrow">Alt text, generated</p>
                <p className="pl-body-s pl-muted">{SIGNUPS_ALT_TEXT}</p>
              </div>
            </aside>
          </div>
          <div className="lp-hero-window-foot pl-mono-s">
            <span>
              <GitBranch size={13} aria-hidden="true" /> committed to acme/metrics ·
              charts/signups.svg · 14 KB · alt text included
            </span>
            <span>rendered by &lt;plotlume-chart&gt; · no API call</span>
          </div>
        </div>
        <div className="lp-hero-renders">
          <span className="pl-eyebrow">Renders in</span>
          <ul>
            {RENDERS_IN.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
