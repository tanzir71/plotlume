# T056: Build the destinations section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T056 (build), phase 9 |
| Depends on | T055 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/Destinations.tsx`, `apps/web/src/landing/destinations.css`, `apps/web/src/landing/Destinations.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T056`):

1. `pnpm --filter @plotlume/web test src/landing/Destinations.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/Destinations.tsx apps/web/src/landing/destinations.css apps/web/src/landing/Destinations.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "One chart. Every place you publish." section lists five destinations, each with its audience, the exact snippet in a copyable code block and three points. Builds and CI, AI agents and Everywhere else carry a Preview tag.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file.

## Contracts (do not modify)

```ts
// apps/web/src/design/samples.ts
export const SIGNUPS_ALT_TEXT = = …;
```

```ts
// apps/web/src/design/ui.tsx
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

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });

/** Section heading: a two-line title (split on "\n") with an optional lead paragraph beside it. */
export function SectionHeading({
  title,
  lead,
  id,
}: {
  title: string;
  lead?: ReactNode;
  id?: string;
});

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });

export type CodeLanguage = 'html' | 'json' | 'yaml' | 'shell' | 'text';
```

## Current state

- `apps/web/src/landing/Destinations.tsx` does not exist yet.
- `apps/web/src/landing/destinations.css` does not exist yet.
- `apps/web/src/landing/Destinations.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/Destinations.tsx` with exactly this content:

```tsx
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
```

2. Create `apps/web/src/landing/destinations.css` with exactly this content:

```css
.lp-destinations {
  padding: 96px 0;
  border-top: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.lp-destination-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--pl-border);
}
.lp-destination-list > li {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr) 260px;
  gap: 40px;
  align-items: start;
  padding: 28px 0;
  border-bottom: 1px solid var(--pl-border);
}
.lp-destination-name h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0 8px;
}

@media (max-width: 960px) {
  .lp-destinations {
    padding: 56px 0;
  }
  .lp-destination-list > li {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}
```

3. Create `apps/web/src/landing/Destinations.test.tsx` with exactly this content:

```tsx
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { DESTINATIONS, Destinations } from './Destinations';

describe('Destinations', () => {
  it('lists five destinations with a copyable snippet each', () => {
    renderPage(<Destinations />);
    expect(DESTINATIONS).toHaveLength(5);
    for (const item of DESTINATIONS) {
      expect(screen.getByRole('heading', { name: new RegExp(item.title) })).toBeTruthy();
      expect(screen.getByRole('button', { name: `Copy ${item.filename}` })).toBeTruthy();
    }
  });

  it('tags the three destinations that are not live yet as Preview', () => {
    renderPage(<Destinations />);
    expect(screen.getAllByText('Preview')).toHaveLength(3);
    expect(DESTINATIONS.filter((item) => item.preview).map((item) => item.title)).toEqual([
      'Builds and CI',
      'AI agents',
      'Everywhere else',
    ]);
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/Destinations.tsx apps/web/src/landing/destinations.css apps/web/src/landing/Destinations.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "lists five destinations with a copyable snippet each" is exercised THE SYSTEM SHALL do what that test asserts. (test: "lists five destinations with a copyable snippet each")
- WHEN the behaviour in "tags the three destinations that are not live yet as Preview" is exercised THE SYSTEM SHALL do what that test asserts. (test: "tags the three destinations that are not live yet as Preview")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T056`.
The last line must be `GATE PASS T056`. On `GATE FAIL T056 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T056` prints `GATE PASS T056`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T056: Build the destinations section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
