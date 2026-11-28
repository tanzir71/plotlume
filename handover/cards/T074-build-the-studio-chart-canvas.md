# T074: Build the studio chart canvas

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T074 (build), phase 11 |
| Depends on | T073 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/ChartCanvas.tsx`, `apps/web/src/studio/chart-canvas.css`, `apps/web/src/studio/ChartCanvas.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T074`):

1. `pnpm --filter @plotlume/web test src/studio/ChartCanvas.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/ChartCanvas.tsx apps/web/src/studio/chart-canvas.css apps/web/src/studio/ChartCanvas.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The middle studio card draws the chart with its findings, and for a flagged finding offers "Use the correct number" and "Remove finding".

## Context

Module web-studio. Uses `PortableChart` and `FindingItem`.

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

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

```ts
// apps/web/src/studio/model.ts
export interface StudioFinding {
  readonly text: string;
  readonly receipt: string;
  readonly status: 'verified' | 'flagged';
  /** For flagged findings: the text with the recomputed number. */
  readonly correction?: string;
}
```

## Current state

- `apps/web/src/studio/ChartCanvas.tsx` does not exist yet.
- `apps/web/src/studio/chart-canvas.css` does not exist yet.
- `apps/web/src/studio/ChartCanvas.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/ChartCanvas.tsx` with exactly this content:

```tsx
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { TriangleAlert } from 'lucide-react';

import { PortableChart } from '../components/PortableChart';
import { Button, FindingItem, Tag } from '../design/ui';
import type { StudioFinding } from './model';
import './chart-canvas.css';

export interface ChartCanvasProps {
  spec: ChartSpecV2;
  findings: readonly StudioFinding[];
  theme: 'light' | 'dark';
  onRegenerate: () => void;
  onAcceptCorrection: (index: number) => void;
  onRemoveFinding: (index: number) => void;
}

/** The chart card in the middle of the studio, with its findings and the flagged-finding review. */
export function ChartCanvas({
  spec,
  findings,
  theme,
  onRegenerate,
  onAcceptCorrection,
  onRemoveFinding,
}: ChartCanvasProps) {
  const verified = findings.filter((finding) => finding.status === 'verified').length;
  const flaggedIndex = findings.findIndex((finding) => finding.status === 'flagged');
  const flagged = flaggedIndex >= 0 ? findings[flaggedIndex]! : null;
  return (
    <div className="st-canvas pl-card" data-theme={theme}>
      <PortableChart spec={spec} theme={theme} width={760} height={420} idPrefix="studio" />
      <section className="st-canvas-findings" aria-label="Findings">
        <div className="st-canvas-findings-head">
          <h2 className="pl-label-m">Findings</h2>
          {findings.length > 0 ? (
            <Tag
              tone={verified === findings.length ? 'positive' : 'warning'}
            >{`${verified} of ${findings.length} verified`}</Tag>
          ) : null}
          <Button variant="ghost" size="s" onClick={onRegenerate}>
            Regenerate
          </Button>
        </div>
        {findings.length === 0 ? (
          <p className="pl-body-s pl-muted">
            No findings yet. The generator writes them when it makes the chart.
          </p>
        ) : (
          <ol className="st-canvas-list">
            {findings.map((finding, i) => (
              <FindingItem
                key={finding.text}
                index={i + 1}
                text={finding.text}
                receipt={finding.receipt}
                status={finding.status}
              />
            ))}
          </ol>
        )}
        {flagged ? (
          <div className="st-canvas-flag" role="alert">
            <p className="pl-label-m">
              <TriangleAlert size={15} aria-hidden="true" /> One finding didn’t match your data
            </p>
            <p className="pl-body-s pl-muted">
              It’s hidden from embeds and exports until you choose what to do.
            </p>
            <div className="st-canvas-flag-actions">
              {flagged.correction ? (
                <Button size="s" onClick={() => onAcceptCorrection(flaggedIndex)}>
                  Use the correct number
                </Button>
              ) : null}
              <Button size="s" variant="secondary" onClick={() => onRemoveFinding(flaggedIndex)}>
                Remove finding
              </Button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
```

2. Create `apps/web/src/studio/chart-canvas.css` with exactly this content:

```css
.st-canvas {
  width: 100%;
  max-width: 820px;
  margin: 0 auto;
  overflow: hidden;
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow);
}
.st-canvas .portable-chart {
  padding: 20px 20px 0;
}
.st-canvas .portable-chart svg {
  display: block;
  width: 100%;
  height: auto;
}
.st-canvas-findings {
  padding: 20px 24px 24px;
  border-top: 1px solid var(--pl-border);
}
.st-canvas-findings-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.st-canvas-findings-head h2 {
  margin: 0;
}
.st-canvas-findings-head .pl-btn {
  margin-left: auto;
}
.st-canvas-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.st-canvas-flag {
  margin-top: 20px;
  padding: 16px;
  border: 1px solid var(--pl-warning);
  border-radius: var(--pl-radius-md);
  background: var(--pl-warning-soft);
}
.st-canvas-flag p {
  margin: 0 0 8px;
}
.st-canvas-flag .pl-label-m {
  display: flex;
  align-items: center;
  gap: 8px;
}
.st-canvas-flag-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
```

3. Create `apps/web/src/studio/ChartCanvas.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { ChartCanvas } from './ChartCanvas';
import { sampleSession } from './model';

describe('ChartCanvas', () => {
  it('draws the chart with its verified findings', () => {
    const { spec, findings } = sampleSession('signups');
    const { container } = renderPage(
      <ChartCanvas
        spec={spec}
        findings={findings}
        theme="light"
        onRegenerate={vi.fn()}
        onAcceptCorrection={vi.fn()}
        onRemoveFinding={vi.fn()}
      />,
    );
    expect(container.querySelector('.st-canvas svg')).toBeTruthy();
    expect(screen.getByText('3 of 3 verified')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers the correction for a flagged finding', () => {
    const { spec, findings } = sampleSession('revenue');
    const onAccept = vi.fn();
    const onRemove = vi.fn();
    renderPage(
      <ChartCanvas
        spec={spec}
        findings={findings}
        theme="dark"
        onRegenerate={vi.fn()}
        onAcceptCorrection={onAccept}
        onRemoveFinding={onRemove}
      />,
    );
    expect(screen.getByText('1 of 2 verified')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('One finding didn’t match your data');
    fireEvent.click(screen.getByRole('button', { name: 'Use the correct number' }));
    expect(onAccept).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove finding' }));
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it('explains empty findings', () => {
    const { spec } = sampleSession('latency');
    renderPage(
      <ChartCanvas
        spec={spec}
        findings={[]}
        theme="light"
        onRegenerate={vi.fn()}
        onAcceptCorrection={vi.fn()}
        onRemoveFinding={vi.fn()}
      />,
    );
    expect(screen.getByText(/No findings yet/)).toBeTruthy();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/ChartCanvas.tsx apps/web/src/studio/chart-canvas.css apps/web/src/studio/ChartCanvas.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "draws the chart with its verified findings" is exercised THE SYSTEM SHALL do what that test asserts. (test: "draws the chart with its verified findings")
- WHEN the behaviour in "offers the correction for a flagged finding" is exercised THE SYSTEM SHALL do what that test asserts. (test: "offers the correction for a flagged finding")
- WHEN the behaviour in "explains empty findings" is exercised THE SYSTEM SHALL do what that test asserts. (test: "explains empty findings")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T074`.
The last line must be `GATE PASS T074`. On `GATE FAIL T074 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T074` prints `GATE PASS T074`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T074: Build the studio chart canvas
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
