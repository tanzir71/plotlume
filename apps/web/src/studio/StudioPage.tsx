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
import { PublishDialog } from '../publish/PublishDialog';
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
      {publishing && ready ? (
        <PublishDialog
          spec={ready.spec}
          title={state.title}
          version={state.version}
          findings={state.findings}
          chartId={null}
          onClose={() => setPublishing(false)}
        />
      ) : null}
      {/* @seam:studio-publish */}
    </div>
  );
}
