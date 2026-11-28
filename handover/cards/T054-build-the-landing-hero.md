# T054: Build the landing hero

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T054 (build), phase 9 |
| Depends on | T053 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/Hero.tsx`, `apps/web/src/landing/hero.css`, `apps/web/src/landing/Hero.test.tsx`

**Modify:** none

**Read only:** `apps/web/src/components/PortableChart.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T054`):

1. `pnpm --filter @plotlume/web test src/landing/Hero.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/Hero.tsx apps/web/src/landing/hero.css apps/web/src/landing/Hero.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The landing hero shows the promise, the studio call to action, the install command and the product window with four file tabs (SVG, spec, README, HTML), a light/dark switch and three verified findings.

## Context

Module web-landing. Uses `PortableChart` and the design foundation (`samples.ts` holds `SIGNUPS_SPEC`, `SIGNUPS_FINDINGS`, `SIGNUPS_ALT_TEXT`). Landing class names start with `lp-` so they never collide with `styles.css`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
/** `toCanonicalJson`: the validated spec as JSON with object keys sorted, two-space indent, trailing newline. */
export type ToCanonicalJson = (spec: unknown) => string;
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
// apps/web/src/design/samples.ts
export const SIGNUPS_ALT_TEXT = = …;

export const SIGNUPS_FINDINGS: readonly SampleFinding[];

/** The hero and studio chart: area of weekly signups with the launch annotation and the goal line. */
export const SIGNUPS_SPEC: ChartSpecV2;
```

```ts
// apps/web/src/design/ui.tsx
export function ButtonLink({
  to,
  href,
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
}: ButtonLinkProps);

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

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });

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

/** Numbered finding with its receipt line (Figma "Finding"). */
export function FindingItem({
  index,
  text,
  receipt,
  status = 'verified',
}: {
  index: number;
  text: ReactNode;
  receipt: string;
  status?: 'verified' | 'flagged';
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

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/landing/Hero.tsx` does not exist yet.
- `apps/web/src/landing/hero.css` does not exist yet.
- `apps/web/src/landing/Hero.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/Hero.tsx` with exactly this content:

```tsx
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
```

2. Create `apps/web/src/landing/hero.css` with exactly this content:

```css
.lp-hero {
  padding: 88px 0 72px;
}
.lp-hero-news {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
  color: var(--pl-text-2);
  text-decoration: none;
}
.lp-hero-news svg {
  color: var(--pl-brand);
}
.lp-hero-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  margin: 24px 0 56px;
}
.lp-hero-lead {
  max-width: 600px;
}
.lp-hero-ctas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.lp-hero-install {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  padding: 0 8px 0 14px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
}
.lp-hero-window {
  overflow: hidden;
  box-shadow: var(--pl-shadow);
}
.lp-hero-window-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-right: 12px;
  border-bottom: 1px solid var(--pl-border);
  background: var(--pl-canvas);
}
.lp-hero-files {
  display: flex;
  overflow-x: auto;
}
.lp-hero-files button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-right: 1px solid var(--pl-border);
  background: transparent;
  color: var(--pl-text-2);
  font-family: var(--pl-mono);
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.lp-hero-files button[aria-selected='true'] {
  background: var(--pl-surface);
  color: var(--pl-text);
}
.lp-hero-window-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}
.lp-hero-window-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
}
.lp-hero-file {
  min-width: 0;
  padding: 16px;
}
.lp-hero-file .portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}
.lp-hero-findings {
  padding: 24px;
  border-left: 1px solid var(--pl-border);
}
.lp-hero-findings-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.lp-hero-findings-head h2 {
  margin: 0;
}
.lp-hero-findings-list {
  display: grid;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.lp-hero-alt {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--pl-border);
}
.lp-hero-alt .pl-eyebrow {
  margin: 0 0 6px;
}
.lp-hero-window-foot {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 16px;
  border-top: 1px solid var(--pl-border);
  background: var(--pl-canvas);
  color: var(--pl-text-3);
}
.lp-hero-window-foot span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.lp-hero-renders {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 24px;
  margin-top: 32px;
}
.lp-hero-renders ul {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 28px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--pl-text-2);
  font-size: 14px;
}

@media (max-width: 960px) {
  .lp-hero {
    padding: 48px 0;
  }
  .lp-hero-row {
    flex-direction: column;
    align-items: flex-start;
    margin-bottom: 32px;
  }
  .lp-hero-window-body {
    grid-template-columns: 1fr;
  }
  .lp-hero-findings {
    border-top: 1px solid var(--pl-border);
    border-left: 0;
  }
  .lp-hero-window-foot {
    flex-direction: column;
  }
  .lp-hero-window-tools .pl-mono-s {
    display: none;
  }
}
```

3. Create `apps/web/src/landing/Hero.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { Hero, RENDERS_IN } from './Hero';

describe('Hero', () => {
  it('shows the headline, studio link and three verified findings', () => {
    renderPage(<Hero />);
    expect(screen.getByRole('heading', { level: 1, name: 'Charts you can commit.' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Open the studio/ }).getAttribute('href')).toBe(
      '/app/studio',
    );
    expect(screen.getByText('3 of 3 verified')).toBeTruthy();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3 + RENDERS_IN.length);
  });

  it('switches between the chart file and its spec, README and HTML', () => {
    const { container } = renderPage(<Hero />);
    expect(container.querySelector('.lp-hero-file svg')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'signups.plot.json' }));
    expect(screen.getByText('charts/signups.plot.json')).toBeTruthy();
    expect(container.querySelector('.lp-hero-file')!.textContent).toContain('"type"');
    fireEvent.click(screen.getByRole('tab', { name: 'README.md' }));
    expect(container.querySelector('.lp-hero-file')!.textContent).toContain(
      'prefers-color-scheme: dark',
    );
    fireEvent.click(screen.getByRole('tab', { name: 'index.html' }));
    expect(container.querySelector('.lp-hero-file')!.textContent).toContain('<plotlume-chart');
  });

  it('toggles the chart theme', () => {
    renderPage(<Hero />);
    const dark = screen.getByRole('button', { name: 'Dark' });
    fireEvent.click(dark);
    expect(dark.getAttribute('aria-pressed')).toBe('true');
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/Hero.tsx apps/web/src/landing/hero.css apps/web/src/landing/Hero.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the headline, studio link and three verified findings" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the headline, studio link and three verified findings")
- WHEN the behaviour in "switches between the chart file and its spec, README and HTML" is exercised THE SYSTEM SHALL do what that test asserts. (test: "switches between the chart file and its spec, README and HTML")
- WHEN the behaviour in "toggles the chart theme" is exercised THE SYSTEM SHALL do what that test asserts. (test: "toggles the chart theme")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T054`.
The last line must be `GATE PASS T054`. On `GATE FAIL T054 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T054` prints `GATE PASS T054`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T054: Build the landing hero
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
