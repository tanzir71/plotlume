# T050: Add the PortableChart React component

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T050 (build), phase 8 |
| Depends on | C7 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R11 |

**Create:** `apps/web/src/components/PortableChart.tsx`, `apps/web/src/components/PortableChart.test.tsx`

**Modify:** none

**Read only:** `apps/web/src/components/ChartRenderer.tsx`, `apps/web/vitest.config.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T050`):

1. `pnpm --filter @plotlume/web test src/components/PortableChart.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/components/PortableChart.tsx apps/web/src/components/PortableChart.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`<PortableChart spec theme width height chrome idPrefix />` renders a v2 spec with `renderChart` into a div, and shows the error message instead of throwing.

## Context

Module web-gallery. `@plotlume/render` is a dependency of `@plotlume/web` (planner manifest) and the web `pretest` builds it. T051 uses this component in the gallery page.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
export type ChromeMode = 'full' | 'plot';

export interface RenderOptions {
  /** Pixel width of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_WIDTH. */
  readonly width?: number;
  /** Pixel height of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_HEIGHT. */
  readonly height?: number;
  /** Color mode. Default: `spec.theme.mode`, then 'light'. */
  readonly theme?: ThemeMode;
  /** 'full' draws title, description and source inside the SVG; 'plot' draws only the chart. Default 'full'. */
  readonly chrome?: ChromeMode;
  /** Prefix for element ids inside the SVG, so several charts can share one page. Default 'pl'. */
  readonly idPrefix?: string;
}

export class RenderError extends Error {
  readonly code: RenderErrorCode;
  readonly issues: readonly string[];

  constructor(code: RenderErrorCode, message: string, issues: readonly string[] = []) {
    super(message);
    this.name = 'RenderError';
    this.code = code;
    this.issues = issues;
  }
}
```

## Current state

`apps/web/src/components/PortableChart.tsx` does not exist yet.

## Steps

1. Create `apps/web/src/components/PortableChart.tsx` with exactly this content:

```tsx
import type { ChromeMode } from '@plotlume/contracts/render-api';
import { RenderError, renderChart } from '@plotlume/render';
import { useMemo } from 'react';

export interface PortableChartProps {
  /** A chart spec v2 (validated by renderChart). */
  spec: unknown;
  theme: 'light' | 'dark';
  width?: number;
  height?: number;
  chrome?: ChromeMode;
  /** Unique per page so SVG ids do not collide. */
  idPrefix?: string;
}

/** Renders a v2 spec with the portable SVG renderer. Shows the error message instead of throwing. */
export function PortableChart({
  spec,
  theme,
  width = 560,
  height = 360,
  chrome = 'full',
  idPrefix = 'pc',
}: PortableChartProps) {
  const result = useMemo(() => {
    try {
      const rendered = renderChart(spec, { theme, width, height, chrome, idPrefix });
      return { svg: rendered.svg, type: rendered.type as string, error: null };
    } catch (error) {
      return {
        svg: '',
        type: 'error',
        error: error instanceof RenderError ? error.message : 'This chart could not be rendered.',
      };
    }
  }, [spec, theme, width, height, chrome, idPrefix]);
  if (result.error !== null) {
    return (
      <p role="alert" className="portable-chart-error">
        {result.error}
      </p>
    );
  }
  return (
    <div
      className="portable-chart"
      data-testid={`portable-chart-${result.type}`}
      dangerouslySetInnerHTML={{ __html: result.svg }}
    />
  );
}
```

2. Create `apps/web/src/components/PortableChart.test.tsx` with exactly this content:

```tsx
import { FIXTURES_V2 } from '@plotlume/contracts/fixtures-v2';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PortableChart } from './PortableChart';

describe('PortableChart', () => {
  it('renders the portable svg for a v2 spec', () => {
    render(<PortableChart spec={FIXTURES_V2.donut.spec} theme="dark" idPrefix="t1" />);
    const chart = screen.getByTestId('portable-chart-donut');
    expect(chart.querySelectorAll('[data-pl-mark="slice"]')).toHaveLength(5);
    expect(chart.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 560 360');
    expect(chart.querySelector('rect')?.getAttribute('fill')).toBe('#181b1e');
  });

  it('shows the render error instead of throwing', () => {
    render(<PortableChart spec={{ version: '2', type: 'pie' }} theme="light" />);
    expect(screen.getByRole('alert').textContent).toBe('Chart spec is not a valid v2 spec');
  });
});
```

3. Run `pnpm exec prettier --write apps/web/src/components/PortableChart.tsx`.

4. Run `pnpm exec prettier --write apps/web/src/components/PortableChart.test.tsx`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the component renders as in "renders the portable svg for a v2 spec" THE SYSTEM SHALL produce what the test asserts. (test: "renders the portable svg for a v2 spec")
- WHEN the component renders as in "shows the render error instead of throwing" THE SYSTEM SHALL produce what the test asserts. (test: "shows the render error instead of throwing")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T050`.
The last line must be `GATE PASS T050`. On `GATE FAIL T050 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not change `ChartRenderer.tsx` or any existing component.

## Done when

- `verify.ps1 -Card T050` prints `GATE PASS T050`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T050: Add the PortableChart React component
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
