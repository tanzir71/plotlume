# T079: Assemble the studio page

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T079 (build), phase 11 |
| Depends on | T078 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/StudioPage.tsx`, `apps/web/src/studio/studio-page.css`, `apps/web/src/studio/StudioPage.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T079`):

1. `pnpm --filter @plotlume/web test src/studio/StudioPage.test.tsx` -> exit 0, output contains `Tests  7 passed (7)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/StudioPage.tsx apps/web/src/studio/studio-page.css apps/web/src/studio/StudioPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`StudioPage` runs the whole studio: first run, sample sessions with the generation steps, CSV and JSON uploads, the too-large state, prompts, type browsing and the review states from `?state=`.

## Context

Module web-studio. Composes T071 to T078. Uploads go through `normalizeDataset` and `recommendCharts`. The two anchors `// @seam:studio-publish-import` and `{/* @seam:studio-publish */}` stay in the file for seam S008; `publishing` is already tracked in state. Seam S007 adds the `/app/studio` route.

## Contracts (do not modify)

```ts
// packages/contracts/src/chart-catalog.ts
export const CHART_CATALOG = …;
```

```ts
// packages/contracts/src/render-api.ts
/** `recommendCharts`: ranked chart suggestions for a dataset; every suggestion forms a valid v2 spec. */
export type RecommendCharts = (rows: readonly ScalarRow[], limit?: number) => ChartRecommendation[];
```

```ts
// apps/web/src/charts/ChartTypePage.tsx
export function isChartType(value: string | undefined): value is ChartTypeV2;
```

```ts
// apps/web/src/design/samples.ts
/** Fixture account balance shown in fixture preview mode. */
export const FIXTURE_CREDITS = { left: 842, granted: 1000 } as const;

/** Sample datasets offered on the studio's first run. */
export const SAMPLE_DATASETS = …;

export type SampleId = (typeof SAMPLE_DATASETS)[number]['id'];
```

```ts
// apps/web/src/theme/ThemeProvider.tsx
export function useTheme(): ThemeContextValue;
```

```ts
// apps/web/src/studio/ChartCanvas.tsx
/** The chart card in the middle of the studio, with its findings and the flagged-finding review. */
export function ChartCanvas({
  spec,
  findings,
  theme,
  onRegenerate,
  onAcceptCorrection,
  onRemoveFinding,
}: ChartCanvasProps);
```

```ts
// apps/web/src/studio/DataPanel.tsx
/** Left studio panel: the file, its columns and roles, the transform plan and the resulting rows. */
export function DataPanel({
  dataset,
  spec,
  onUpload,
}: {
  dataset: StudioDataset;
  spec: ChartSpecV2;
  onUpload: (file: File) => void;
});
```

```ts
// apps/web/src/studio/Inspector.tsx
/** Right studio panel: chart type, encoding, notes and checks, plus a style tab. */
export function Inspector({
  spec,
  findings,
  previewTheme,
  onPreviewTheme,
  dispatch,
  onBrowse,
}: InspectorProps);
```

```ts
// apps/web/src/studio/model.ts
export const CREDITS_PER_PROMPT: Readonly<Record<StudioMode, number>> = { flash: 1, pro: 4 };

export const PROMPT_SUGGESTIONS = …;

export function initialStudioState(credits: number): StudioState;

/** Rules the fixture engine applies to a prompt. Returns null when the prompt needs the live generator. */
export function interpretPrompt(prompt: string): StudioAction | null;

/** A finished fixture session for each sample dataset, as the generator would return it. */
export function sampleSession(id: SampleId): Extract<StudioAction, { type: 'load' }> {
  if (id === 'signups');

export function studioReducer(state: StudioState, action: StudioAction): StudioState;

export type StudioAction =
```

```ts
// apps/web/src/studio/PromptBar.tsx
/** Prompt input with the Flash/Pro switch, the credit estimate and suggestion chips. */
export function PromptBar({
  mode,
  onMode,
  credits,
  placeholder,
  suggestions,
  onSubmit,
}: PromptBarProps);
```

```ts
// apps/web/src/studio/StudioStates.tsx
/** First run: drop a file, paste rows or start from a sample. */
export function EmptyState({
  heading,
  onSample,
  onUpload,
  error,
}: {
  heading: string;
  onSample: (id: SampleId) => void;
  onUpload: (file: File) => void;
  error: string | null;
});

export const GENERATING_STEPS = …;

/** Progress while a chart is made: finished steps, the current step and the ones still to run. */
export function GeneratingState({ done, onCancel }: { done: number; onCancel: () => void });

/** Shown when a file is over the dataset limits. */
export function TooLargeState({ file, onReset }: { file: LargeFile; onReset: () => void });

export interface LargeFile {
  readonly name: string;
  readonly byteSize: number;
  readonly rows: number;
  readonly columns: number;
}
```

```ts
// apps/web/src/studio/StudioTopBar.tsx
/** Studio header: workspace and editable title, version, credits, versions list and Publish. */
export function StudioTopBar({
  workspace,
  title,
  version,
  saved,
  credits,
  onRename,
  onPublish,
  canPublish,
}: StudioTopBarProps);
```

```ts
// apps/web/src/studio/TypeBrowser.tsx
/** Dialog with all 46 chart types, grouped by family, marking which ones the current data can draw. */
export function TypeBrowser({ spec, datasetName, onClose, onUse }: TypeBrowserProps);
```

## Current state

- `apps/web/src/studio/StudioPage.tsx` does not exist yet.
- `apps/web/src/studio/studio-page.css` does not exist yet.
- `apps/web/src/studio/StudioPage.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/StudioPage.tsx` with exactly this content:

```tsx
import { CHART_CATALOG } from '@plotlume/contracts/chart-catalog';
import { normalizeDataset, PlotlumeValidationError } from '@plotlume/contracts';
import { recommendCharts } from '@plotlume/render';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { isChartType } from '../charts/ChartTypePage';
import { FIXTURE_CREDITS, SAMPLE_DATASETS, type SampleId } from '../design/samples';
import { useTheme } from '../theme/ThemeProvider';
import { ChartCanvas } from './ChartCanvas';
import { DataPanel } from './DataPanel';
import { Inspector } from './Inspector';
import {
  CREDITS_PER_PROMPT,
  PROMPT_SUGGESTIONS,
  initialStudioState,
  interpretPrompt,
  sampleSession,
  studioReducer,
  type StudioAction,
} from './model';
import { PromptBar } from './PromptBar';
import {
  EmptyState,
  GENERATING_STEPS,
  GeneratingState,
  TooLargeState,
  type LargeFile,
} from './StudioStates';
import { StudioTopBar } from './StudioTopBar';
import { TypeBrowser } from './TypeBrowser';
// @seam:studio-publish-import
import './studio-page.css';

type LoadAction = Extract<StudioAction, { type: 'load' }>;

const DEMO_LARGE_FILE: LargeFile = {
  name: 'events_2026.csv',
  byteSize: 8_808_038,
  rows: 412_118,
  columns: 9,
};

function isSample(value: string | null): value is SampleId {
  return SAMPLE_DATASETS.some((sample) => sample.id === value);
}

/** Reads a file as text with FileReader, which every browser and the test DOM support. */
export function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error(`${file.name} could not be read.`));
    reader.readAsText(file);
  });
}

function titleFromFile(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : 'Untitled chart';
}

/**
 * The chart studio at /app/studio. Query parameters: `sample` loads a sample, `type` switches to a chart type
 * after loading, and `state` (generating, too-large, no-credits, flagged) opens a state for review.
 */
export function StudioPage({
  stepMs = 350,
  workspace = 'acme',
}: {
  stepMs?: number;
  workspace?: string;
}) {
  const [params] = useSearchParams();
  const view = params.get('state');
  const typeParam = params.get('type') ?? undefined;
  const wantedType = isChartType(typeParam) ? typeParam : null;
  const { resolvedTheme } = useTheme();
  const [state, dispatch] = useReducer(
    studioReducer,
    view === 'no-credits' ? 0 : FIXTURE_CREDITS.left,
    initialStudioState,
  );
  const [step, setStep] = useState(view === 'generating' ? 2 : 0);
  const [largeFile, setLargeFile] = useState<LargeFile | null>(
    view === 'too-large' ? DEMO_LARGE_FILE : null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>(resolvedTheme);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const finish = useCallback(
    (action: LoadAction) => {
      dispatch(action);
      if (wantedType && wantedType !== action.spec.type)
        dispatch({ type: 'setChartType', chartType: wantedType });
    },
    [wantedType],
  );

  const startSession = useCallback(
    (action: LoadAction) => {
      clearTimers();
      setLargeFile(null);
      setNotice(null);
      if (stepMs === 0) {
        finish(action);
        return;
      }
      dispatch({ type: 'generate' });
      setStep(0);
      GENERATING_STEPS.forEach((_, i) => {
        timers.current.push(window.setTimeout(() => setStep(i + 1), stepMs * (i + 1)));
      });
      timers.current.push(
        window.setTimeout(() => finish(action), stepMs * (GENERATING_STEPS.length + 1)),
      );
    },
    [finish, stepMs],
  );

  useEffect(() => {
    const sample = params.get('sample');
    if (view === 'generating') dispatch({ type: 'generate' });
    else if (view === 'no-credits') finish(sampleSession('signups'));
    else if (view === 'flagged') finish(sampleSession('revenue'));
    else if (isSample(sample)) startSession(sampleSession(sample));
    return clearTimers;
    // Runs once on mount: the query string only seeds the first view.
  }, []);

  const upload = async (file: File) => {
    const text = await readFileText(file);
    try {
      const input = file.name.toLowerCase().endsWith('.json')
        ? { format: 'json' as const, rows: JSON.parse(text) as unknown }
        : { format: 'csv' as const, content: text };
      const { rows, metadata } = normalizeDataset(input);
      const recommendation = recommendCharts(rows, 1)[0];
      if (!recommendation) {
        setNotice(
          `Plotlume couldn’t find a chart for ${file.name}. Check that it has a header row and a numeric column.`,
        );
        return;
      }
      const title = titleFromFile(file.name);
      startSession({
        type: 'load',
        title,
        dataset: {
          name: file.name,
          rows,
          byteSize: metadata.byteSize,
          plan: ['Use the rows as uploaded'],
        },
        spec: {
          version: '2',
          type: recommendation.type,
          title,
          description: `${rows.length} rows from ${file.name}`,
          data: rows,
          encoding: recommendation.encoding,
        },
        findings: [],
      });
    } catch (error) {
      if (error instanceof PlotlumeValidationError && error.message.includes('maximum')) {
        const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
        setLargeFile({
          name: file.name,
          byteSize: file.size,
          rows: Math.max(0, lines.length - 1),
          columns: (lines[0] ?? '').split(',').length,
        });
      } else {
        setNotice(error instanceof Error ? error.message : `${file.name} could not be read.`);
      }
    }
  };

  const submitPrompt = (prompt: string) => {
    if (!state.spec) {
      setNotice('Add data or pick a sample first.');
      return;
    }
    const action = interpretPrompt(prompt);
    if (!action) {
      setNotice(
        'That change needs the AI generator, which isn’t connected to the studio yet. Try “Show as bars” or “Make it a KPI”.',
      );
      return;
    }
    dispatch(action);
    dispatch({ type: 'spendCredits', amount: CREDITS_PER_PROMPT[state.mode] });
    setNotice(null);
  };

  const prompt = (placeholder: string, suggestions: readonly string[]) => (
    <div className="st-prompt-dock">
      {notice ? (
        <p className="st-notice pl-body-s" role="status">
          {notice}
        </p>
      ) : null}
      <PromptBar
        mode={state.mode}
        onMode={(mode) => dispatch({ type: 'setMode', mode })}
        credits={state.credits}
        placeholder={placeholder}
        suggestions={suggestions}
        onSubmit={submitPrompt}
      />
    </div>
  );

  const ready =
    state.phase === 'ready' && state.spec && state.dataset
      ? { spec: state.spec, dataset: state.dataset }
      : null;
  return (
    <div className="st-page" data-publishing={publishing}>
      <StudioTopBar
        workspace={workspace}
        title={state.title}
        version={state.version}
        saved={state.saved}
        credits={state.credits}
        onRename={(title) => dispatch({ type: 'rename', title })}
        onPublish={() => setPublishing(true)}
        canPublish={
          ready !== null && state.findings.every((finding) => finding.status === 'verified')
        }
      />
      {ready ? (
        <div className="st-body">
          <DataPanel
            dataset={ready.dataset}
            spec={ready.spec}
            onUpload={(file) => void upload(file)}
          />
          <main id="main" className="st-main">
            <ChartCanvas
              spec={ready.spec}
              findings={state.findings}
              theme={previewTheme}
              onRegenerate={() =>
                setNotice(
                  'Regenerating needs the AI generator, which isn’t connected to the studio yet.',
                )
              }
              onAcceptCorrection={(index) => dispatch({ type: 'acceptCorrection', index })}
              onRemoveFinding={(index) => dispatch({ type: 'removeFinding', index })}
            />
            {prompt('Ask for a change: “compare with last year”', PROMPT_SUGGESTIONS)}
          </main>
          <Inspector
            spec={ready.spec}
            findings={state.findings}
            previewTheme={previewTheme}
            onPreviewTheme={setPreviewTheme}
            dispatch={dispatch}
            onBrowse={() => setBrowsing(true)}
          />
        </div>
      ) : (
        <main id="main" className="st-solo">
          {largeFile ? (
            <TooLargeState
              file={largeFile}
              onReset={() => {
                setLargeFile(null);
                dispatch({ type: 'reset' });
              }}
            />
          ) : state.phase === 'generating' ? (
            <GeneratingState
              done={step}
              onCancel={() => {
                clearTimers();
                dispatch({ type: 'reset' });
              }}
            />
          ) : (
            <>
              <EmptyState
                heading={
                  wantedType
                    ? `Make a ${CHART_CATALOG[wantedType].label.toLowerCase()} chart`
                    : 'Make your first chart'
                }
                onSample={(id) => startSession(sampleSession(id))}
                onUpload={(file) => void upload(file)}
                error={null}
              />
              {prompt('What do you want to see? e.g. “weekly signups, mark the launch”', [])}
            </>
          )}
        </main>
      )}
      {browsing && ready ? (
        <TypeBrowser
          spec={ready.spec}
          datasetName={ready.dataset.name}
          onClose={() => setBrowsing(false)}
          onUse={(chartType) => {
            dispatch({ type: 'setChartType', chartType });
            setBrowsing(false);
          }}
        />
      ) : null}
      {/* @seam:studio-publish */}
    </div>
  );
}
```

2. Create `apps/web/src/studio/studio-page.css` with exactly this content:

```css
.st-page {
  display: grid;
  grid-template-rows: 56px minmax(0, 1fr);
  height: 100vh;
  background: var(--pl-canvas);
  color: var(--pl-text);
}
.st-body {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr) 340px;
  min-height: 0;
}
.st-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-height: 0;
  padding: 32px;
  overflow-y: auto;
}
.st-prompt-dock {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  padding-top: 8px;
  background: linear-gradient(to bottom, transparent, var(--pl-canvas) 24px);
}
.st-notice {
  width: 100%;
  max-width: 720px;
  margin: 0 auto 10px;
  padding: 10px 14px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  color: var(--pl-text-2);
}
.st-solo {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0 24px 32px;
  overflow-y: auto;
}

@media (max-width: 1100px) {
  .st-page {
    height: auto;
    min-height: 100vh;
  }
  .st-body {
    grid-template-columns: 1fr;
  }
  .st-main {
    order: -1;
    padding: 16px;
  }
  .st-data,
  .st-inspector {
    border: 0;
    border-top: 1px solid var(--pl-border);
  }
}
```

3. Create `apps/web/src/studio/StudioPage.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { StudioPage } from './StudioPage';

describe('StudioPage', () => {
  it('opens on the first-run screen and loads a sample', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio');
    expect(screen.getByRole('heading', { name: 'Make your first chart' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Weekly signups/ }));
    expect(screen.getByRole('complementary', { name: 'Inspector' })).toBeTruthy();
    expect(screen.getByText('3 of 3 verified')).toBeTruthy();
  });

  it('applies prompts the preview understands and explains the rest', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?sample=signups');
    fireEvent.click(screen.getByRole('button', { name: 'Show as bars' }));
    expect(screen.getByRole('button', { name: /^Column$/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByText('841')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add last year' }));
    expect(screen.getByText(/needs the AI generator/)).toBeTruthy();
  });

  it('switches type from the browser and from the type query parameter', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?sample=signups&type=line');
    expect(screen.getByRole('button', { name: 'Line' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Browse all 46 types/ }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Numbers' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Table/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Use Table' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Table' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the review states from the state parameter', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?state=no-credits');
    expect(screen.getByText(/You’re out of credits/)).toBeTruthy();
  });

  it('shows the flagged finding and blocks Publish until it is resolved', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?state=flagged');
    const publish = screen.getByRole('button', { name: 'Publish' }) as HTMLButtonElement;
    expect(publish.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Use the correct number' }));
    expect(publish.disabled).toBe(false);
  });

  it('shows the too-large state', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?state=too-large');
    expect(
      screen.getByRole('heading', { name: 'That file is bigger than a chart needs' }),
    ).toBeTruthy();
  });

  it('loads an uploaded CSV with a recommended chart', async () => {
    const { container } = renderPage(<StudioPage stepMs={0} />, '/app/studio');
    const file = new File(
      ['month,orders\n2026-01,12\n2026-02,18\n2026-03,25\n'],
      'monthly_orders.csv',
      { type: 'text/csv' },
    );
    fireEvent.change(screen.getByLabelText('Choose a CSV or JSON file'), {
      target: { files: [file] },
    });
    await waitFor(() => expect(screen.getByText('monthly_orders.csv')).toBeTruthy());
    expect(screen.getByRole('navigation', { name: 'Chart' }).textContent).toContain(
      'Monthly orders',
    );
    expect(container.querySelector('.st-canvas svg')).toBeTruthy();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/StudioPage.tsx apps/web/src/studio/studio-page.css apps/web/src/studio/StudioPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "opens on the first-run screen and loads a sample" is exercised THE SYSTEM SHALL do what that test asserts. (test: "opens on the first-run screen and loads a sample")
- WHEN the behaviour in "applies prompts the preview understands and explains the rest" is exercised THE SYSTEM SHALL do what that test asserts. (test: "applies prompts the preview understands and explains the rest")
- WHEN the behaviour in "switches type from the browser and from the type query parameter" is exercised THE SYSTEM SHALL do what that test asserts. (test: "switches type from the browser and from the type query parameter")
- WHEN the behaviour in "opens the review states from the state parameter" is exercised THE SYSTEM SHALL do what that test asserts. (test: "opens the review states from the state parameter")
- WHEN the behaviour in "shows the flagged finding and blocks Publish until it is resolved" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the flagged finding and blocks Publish until it is resolved")
- WHEN the behaviour in "shows the too-large state" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the too-large state")
- WHEN the behaviour in "loads an uploaded CSV with a recommended chart" is exercised THE SYSTEM SHALL do what that test asserts. (test: "loads an uploaded CSV with a recommended chart")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T079`.
The last line must be `GATE PASS T079`. On `GATE FAIL T079 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not remove or move the two `@seam:studio-publish` anchors.
- Do not edit `App.tsx`; seam S007 adds the route.

## Done when

- `verify.ps1 -Card T079` prints `GATE PASS T079`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T079: Assemble the studio page
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
