import { renderChart } from '@plotlume/render';
import { describe, expect, it } from 'vitest';

import { LATENCY_ROWS, SIGNUPS_ROWS, SIGNUPS_SPEC, STATE_ROWS } from '../design/samples';
import { encodingFor, fitAllTypes, profileColumns, recommendedTypes, specForType } from './fit';

describe('studio fit', () => {
  it('profiles dates, numbers, regions and text', () => {
    expect(profileColumns(SIGNUPS_ROWS).map((column) => column.kind)).toEqual([
      'date',
      'number',
      'text',
      'text',
    ]);
    expect(profileColumns(STATE_ROWS).map((column) => column.kind)).toEqual(['region', 'number']);
  });

  it('builds encodings from the profile and refuses types the data cannot fill', () => {
    const columns = profileColumns(LATENCY_ROWS);
    expect(encodingFor('bar', columns)).toEqual({ category: 'region', value: 'p95_ms' });
    expect(encodingFor('scatter', columns)).toBeNull();
    expect(encodingFor('choropleth', profileColumns(STATE_ROWS))).toEqual({
      region: 'state',
      value: 'rate',
    });
  });

  it('redraws the signups chart as a column chart and drops time notes', () => {
    const next = specForType(SIGNUPS_SPEC, 'column');
    expect(next?.type).toBe('column');
    expect(next?.annotations).toBeUndefined();
    expect(next?.title).toBe(SIGNUPS_SPEC.title);
    expect(() => renderChart(next)).not.toThrow();
    expect(specForType(SIGNUPS_SPEC, 'line')?.annotations).toEqual(SIGNUPS_SPEC.annotations);
    expect(specForType(SIGNUPS_SPEC, 'choropleth')).toBeNull();
  });

  it('marks which of the 46 types fit and ranks recommendations', () => {
    const fits = fitAllTypes(SIGNUPS_SPEC);
    expect(fits).toHaveLength(46);
    expect(fits.find((fit) => fit.type === 'area')?.fits).toBe(true);
    expect(fits.find((fit) => fit.type === 'tile-grid-map')?.fits).toBe(false);
    expect(fits.filter((fit) => fit.fits).length).toBeGreaterThan(10);
    expect(recommendedTypes(SIGNUPS_SPEC)).toEqual(['area', 'line', 'histogram']);
  });
});
