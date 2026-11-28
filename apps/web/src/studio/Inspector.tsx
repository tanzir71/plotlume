import {
  CHART_CATALOG,
  CHART_TYPES_V2,
  type ChartTypeV2,
  type EncodingChannel,
} from '@plotlume/contracts/chart-catalog';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { AreaChart, BarChart3, ChevronRight, LineChart, Shapes, Table, X } from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';

import { CheckItem, CheckList, Segmented, Tabs, ToggleField } from '../design/ui';
import { fitAllTypes, profileColumns, recommendedTypes } from './fit';
import { publishChecks, type StudioAction, type StudioFinding } from './model';
import './inspector.css';

type InspectorTab = 'chart' | 'style' | 'checks';

const TYPE_ICONS: Partial<
  Record<ChartTypeV2, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>>
> = {
  line: LineChart,
  'multi-line': LineChart,
  area: AreaChart,
  column: BarChart3,
  bar: BarChart3,
  table: Table,
};

export interface InspectorProps {
  spec: ChartSpecV2;
  findings: readonly StudioFinding[];
  previewTheme: 'light' | 'dark';
  onPreviewTheme: (theme: 'light' | 'dark') => void;
  dispatch: (action: StudioAction) => void;
  onBrowse: () => void;
}

/** The four quick types: the current type, two recommendations and Table. */
export function quickTypes(spec: ChartSpecV2): ChartTypeV2[] {
  const list = recommendedTypes(spec, 3);
  return list.includes('table') ? list : [...list, 'table'];
}

/** Right studio panel: chart type, encoding, notes and checks, plus a style tab. */
export function Inspector({
  spec,
  findings,
  previewTheme,
  onPreviewTheme,
  dispatch,
  onBrowse,
}: InspectorProps) {
  const [tab, setTab] = useState<InspectorTab>('chart');
  const fitCount = useMemo(() => fitAllTypes(spec).filter((fit) => fit.fits).length, [spec]);
  const checks = publishChecks(spec, findings);
  const warnings = checks.filter((check) => check.tone === 'warning').length;
  const columns = profileColumns(spec.data);
  const info = CHART_CATALOG[spec.type];
  const channels = info.required.filter(
    (channel): channel is EncodingChannel => channel !== 'series' || Boolean(spec.encoding.series),
  );
  const checkList = (
    <CheckList>
      {checks.map((check) => (
        <CheckItem key={check.text} tone={check.tone}>
          {check.text}
        </CheckItem>
      ))}
    </CheckList>
  );
  return (
    <aside className="st-inspector" aria-label="Inspector">
      <Tabs
        label="Inspector"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'chart', label: 'Chart' },
          { value: 'style', label: 'Style' },
          { value: 'checks', label: warnings > 0 ? `Checks · ${warnings}` : 'Checks' },
        ]}
      />
      {tab === 'chart' ? (
        <>
          <section className="st-inspector-section">
            <h2 className="pl-label-s pl-muted">Chart type</h2>
            <div className="st-inspector-types">
              {quickTypes(spec).map((type) => {
                const Icon = TYPE_ICONS[type] ?? Shapes;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={spec.type === type}
                    onClick={() => dispatch({ type: 'setChartType', chartType: type })}
                  >
                    <Icon size={16} aria-hidden={true} />
                    {CHART_CATALOG[type].label}
                  </button>
                );
              })}
            </div>
            <button type="button" className="st-inspector-browse" onClick={onBrowse}>
              <span>Browse all {CHART_TYPES_V2.length} types</span>
              <span className="pl-mono-s pl-faint">{fitCount} fit this data</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
            <p className="st-inspector-note pl-body-s pl-muted">{`${info.label}: ${info.useWhen.toLowerCase()}. Switching type is free.`}</p>
          </section>
          <section className="st-inspector-section">
            <h2 className="pl-label-s pl-muted">Encoding</h2>
            <div className="st-inspector-fields">
              {channels.map((channel) => {
                const current =
                  channel === 'series'
                    ? (spec.encoding.series?.[0]?.key ?? '')
                    : String(spec.encoding[channel] ?? '');
                return (
                  <label key={channel}>
                    <span>{channel === 'series' ? 'Y' : channel.toUpperCase()}</span>
                    <select
                      value={current}
                      onChange={(event) =>
                        dispatch({ type: 'setEncoding', channel, column: event.target.value })
                      }
                    >
                      {columns.map((column) => (
                        <option key={column.name} value={column.name}>
                          {`${column.name} · ${column.kind}`}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
              {spec.encoding.series || spec.encoding.y ? (
                <label>
                  <span>Y axis</span>
                  <select
                    value={spec.axis?.y?.min === 0 ? 'zero' : 'auto'}
                    onChange={(event) =>
                      dispatch({ type: 'setYMin', min: event.target.value === 'zero' ? 0 : null })
                    }
                  >
                    <option value="zero">starts at 0</option>
                    <option value="auto">fitted to data</option>
                  </select>
                </label>
              ) : null}
            </div>
          </section>
          {spec.annotations?.length || spec.references?.length ? (
            <section className="st-inspector-section">
              <h2 className="pl-label-s pl-muted">Annotations</h2>
              <ul className="st-inspector-notes">
                {spec.annotations?.map((note, i) => (
                  <li key={`a-${note.label}`}>
                    <span>{note.label}</span>
                    <span className="pl-mono-s pl-faint">{`x = ${String(note.x)}`}</span>
                    <button
                      type="button"
                      className="pl-icon-btn"
                      aria-label={`Remove ${note.label}`}
                      onClick={() => dispatch({ type: 'removeAnnotation', index: i })}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </li>
                ))}
                {spec.references?.map((reference) => (
                  <li key={`r-${reference.label}`}>
                    <span>{reference.label}</span>
                    <span className="pl-mono-s pl-faint">{`${reference.axis} = ${reference.value.toLocaleString('en-US')} · reference`}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="st-inspector-section">
            <h2 className="pl-label-s pl-muted">Checks before publishing</h2>
            {checkList}
          </section>
        </>
      ) : tab === 'style' ? (
        <section className="st-inspector-section st-inspector-style">
          <Segmented
            label="Preview theme"
            value={previewTheme}
            onChange={onPreviewTheme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <ToggleField
            label="Show legend"
            checked={spec.legend?.show ?? true}
            onChange={(show) => dispatch({ type: 'setLegend', show })}
          />
          <p className="pl-body-s pl-muted">
            Exports include both themes. Embeds follow the reader’s page.
          </p>
        </section>
      ) : (
        <section className="st-inspector-section">{checkList}</section>
      )}
    </aside>
  );
}
