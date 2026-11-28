import { Check, Code, FileText, Loader, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

import { SAMPLE_DATASETS, type SampleId } from '../design/samples';
import { ChartThumb } from '../design/thumbs';
import { Button, Tag } from '../design/ui';
import { ACCEPTED_FILES } from './DataPanel';
import './studio-states.css';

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
}) {
  return (
    <section className="st-empty" aria-labelledby="studio-empty-title">
      <h1 id="studio-empty-title" className="pl-h1">
        {heading}
      </h1>
      <p className="pl-body-m pl-muted">
        Bring data and say what you want to see. Nothing is stored until you save, and raw rows are
        never stored at all.
      </p>
      <div className="st-empty-grid">
        <label
          className="st-empty-drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file) onUpload(file);
          }}
        >
          <Upload size={20} aria-hidden="true" />
          <strong>Drop a CSV or JSON file</strong>
          <span className="pl-body-s pl-muted">
            or choose one from your computer · up to 1,000 rows
          </span>
          <input
            type="file"
            accept={ACCEPTED_FILES}
            className="sr-only"
            aria-label="Choose a CSV or JSON file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUpload(file);
              event.target.value = '';
            }}
          />
        </label>
        <div className="st-empty-samples">
          <p className="pl-label-s pl-muted">Or start from a sample</p>
          <ul>
            {SAMPLE_DATASETS.map((sample) => (
              <li key={sample.id}>
                <button type="button" onClick={() => onSample(sample.id)}>
                  <ChartThumb type={sample.id === 'latency' ? 'bar' : 'area'} />
                  <span>
                    <strong>{sample.name}</strong>
                    <span className="pl-mono-s pl-faint">{sample.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/charts/line" className="st-empty-spec pl-body-s">
            <Code size={14} aria-hidden="true" /> Write a spec by hand, no AI and no credits
          </Link>
        </div>
      </div>
      {error ? (
        <p className="st-empty-error pl-body-s" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

export const GENERATING_STEPS = [
  'Read the rows and columns',
  'Planned the chart',
  'Running the transform plan',
  'Writing findings',
  'Checking every number against your rows',
] as const;

/** Progress while a chart is made: finished steps, the current step and the ones still to run. */
export function GeneratingState({ done, onCancel }: { done: number; onCancel: () => void }) {
  return (
    <section className="st-generating pl-card" aria-live="polite" aria-label="Making your chart">
      <div className="st-generating-head">
        <h2 className="pl-h4">Making your chart</h2>
        <Button variant="ghost" size="s" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      <ol>
        {GENERATING_STEPS.map((step, i) => (
          <li key={step} data-state={i < done ? 'done' : i === done ? 'running' : 'waiting'}>
            {i < done ? (
              <Check size={15} aria-hidden="true" />
            ) : i === done ? (
              <Loader size={15} aria-hidden="true" />
            ) : (
              <span className="st-generating-dot" aria-hidden="true" />
            )}
            {step}
          </li>
        ))}
      </ol>
      <p className="st-generating-note pl-body-s pl-muted">
        Credits are held while the chart is made. Whatever isn’t used goes back to your balance.
      </p>
    </section>
  );
}

export interface LargeFile {
  readonly name: string;
  readonly byteSize: number;
  readonly rows: number;
  readonly columns: number;
}

/** Shown when a file is over the dataset limits. */
export function TooLargeState({ file, onReset }: { file: LargeFile; onReset: () => void }) {
  return (
    <section className="st-large pl-card" aria-labelledby="studio-large-title">
      <div className="st-large-file">
        <FileText size={16} aria-hidden="true" />
        <div>
          <strong>{file.name}</strong>
          <span className="pl-mono-s pl-faint">
            {(file.byteSize / 1_048_576).toFixed(1)} MB · {file.rows.toLocaleString('en-US')} rows ·{' '}
            {file.columns} columns
          </span>
        </div>
        <span className="pl-body-s pl-faint">Not uploaded</span>
      </div>
      <h2 id="studio-large-title" className="pl-h4">
        That file is bigger than a chart needs
      </h2>
      <p className="pl-body-s pl-muted">
        Charts work from up to 1,000 rows and 128 KB. Group or filter the rows first, then upload
        the smaller file. The raw rows never leave your machine.
      </p>
      <div className="st-large-actions">
        <Button disabled>
          Group in browser <Tag tone="brand">Preview</Tag>
        </Button>
        <Button variant="secondary" onClick={onReset}>
          Choose another file
        </Button>
      </div>
    </section>
  );
}
