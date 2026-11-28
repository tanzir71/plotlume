import { describe, expect, it } from 'vitest';

import { SIGNUPS_SPEC } from '../design/samples';
import {
  initialStudioState,
  interpretPrompt,
  publishChecks,
  sampleSession,
  studioReducer,
  type StudioState,
} from './model';

function ready(): StudioState {
  return studioReducer(initialStudioState(842), sampleSession('signups'));
}

describe('studio model', () => {
  it('starts empty and loads a sample session', () => {
    const empty = initialStudioState(842);
    expect(empty.phase).toBe('empty');
    expect(studioReducer(empty, { type: 'generate' }).phase).toBe('generating');
    const state = ready();
    expect(state.phase).toBe('ready');
    expect(state.title).toBe('Weekly signups');
    expect(state.spec).toBe(SIGNUPS_SPEC);
    expect(state.findings).toHaveLength(3);
    expect(state.saved).toBe(true);
  });

  it('switches chart type and marks the chart unsaved', () => {
    const next = studioReducer(ready(), { type: 'setChartType', chartType: 'column' });
    expect(next.spec?.type).toBe('column');
    expect(next.saved).toBe(false);
    expect(
      studioReducer(ready(), { type: 'setChartType', chartType: 'choropleth' }).spec?.type,
    ).toBe('area');
  });

  it('edits the y axis, legend and annotations', () => {
    expect(studioReducer(ready(), { type: 'setYMin', min: null }).spec?.axis?.y).toBeUndefined();
    expect(studioReducer(ready(), { type: 'setLegend', show: false }).spec?.legend).toEqual({
      position: 'top',
      show: false,
    });
    expect(
      studioReducer(ready(), { type: 'removeAnnotation', index: 0 }).spec?.annotations,
    ).toBeUndefined();
  });

  it('resolves a flagged finding and spends credits', () => {
    let state = studioReducer(initialStudioState(3), sampleSession('revenue'));
    expect(state.findings[1]?.status).toBe('flagged');
    state = studioReducer(state, { type: 'acceptCorrection', index: 1 });
    expect(state.findings[1]).toEqual({
      text: 'Every fourth month ran 6 above trend.',
      receipt: 'rows 4, 8 … 36 · revenue · recomputed',
      status: 'verified',
    });
    expect(studioReducer(state, { type: 'removeFinding', index: 0 }).findings).toHaveLength(1);
    expect(studioReducer(state, { type: 'spendCredits', amount: 4 }).credits).toBe(0);
  });

  it('turns simple prompts into edits and leaves the rest to the generator', () => {
    expect(interpretPrompt('Show as bars')).toEqual({ type: 'setChartType', chartType: 'column' });
    expect(interpretPrompt('Make it a KPI')).toEqual({
      type: 'setChartType',
      chartType: 'kpi-sparkline',
    });
    expect(interpretPrompt('start the axis at zero')).toEqual({ type: 'setYMin', min: 0 });
    expect(interpretPrompt('Add last year')).toBeNull();
  });

  it('renames only to non-empty titles', () => {
    expect(studioReducer(ready(), { type: 'rename', title: '  Signups  ' }).title).toBe('Signups');
    expect(studioReducer(ready(), { type: 'rename', title: ' ' }).title).toBe('Weekly signups');
  });

  it('maps a column to a channel only when the spec stays valid', () => {
    const state = studioReducer(ready(), { type: 'setChartType', chartType: 'column' });
    expect(
      studioReducer(state, { type: 'setEncoding', channel: 'category', column: 'week_of' }).spec
        ?.encoding.category,
    ).toBe('week_of');
    expect(
      studioReducer(state, { type: 'setEncoding', channel: 'value', column: 'week_of' }).spec,
    ).toBe(state.spec);
  });

  it('lists the checks before publishing', () => {
    const state = ready();
    expect(publishChecks(state.spec!, state.findings)).toEqual([
      { tone: 'positive', text: 'Y axis starts at zero' },
      { tone: 'positive', text: 'All findings recomputed from rows' },
      {
        tone: 'warning',
        text: 'Goal 1,200 isn’t in your data. It’s shown as a reference you added.',
      },
    ]);
    const revenue = studioReducer(initialStudioState(5), sampleSession('revenue'));
    expect(publishChecks(revenue.spec!, revenue.findings)[1]).toEqual({
      tone: 'warning',
      text: '1 finding didn’t match your data',
    });
  });
});
