import {
  CHART_CATALOG,
  CHART_FAMILIES,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
  type ChartFamily,
  type ChartTypeV2,
} from '@plotlume/contracts/chart-catalog';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { Check, Search, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CHANNEL_NEEDS, joinWords } from '../charts/content';
import { ChartThumb } from '../design/thumbs';
import { Button, Dialog, Tabs } from '../design/ui';
import { fitAllTypes, profileColumns, recommendedTypes } from './fit';
import './type-browser.css';

type BrowserTab = 'all' | ChartFamily;

const SHORT_LABELS: Readonly<Record<ChartFamily, string>> = {
  time: 'Time',
  compare: 'Compare',
  part: 'Part',
  distribution: 'Distribution',
  relationship: 'Relationship',
  flow: 'Flow',
  maps: 'Maps',
  numbers: 'Numbers',
};

/** "Needs: …" text for a type, built from its required channels. */
export function typeNeeds(type: ChartTypeV2): string {
  const needs = CHART_CATALOG[type].required.map((channel) => CHANNEL_NEEDS[channel]);
  return needs.length > 0 ? `Needs ${joinWords(needs)}` : 'Works with any columns';
}

export interface TypeBrowserProps {
  spec: ChartSpecV2;
  datasetName: string;
  onClose: () => void;
  onUse: (type: ChartTypeV2) => void;
}

/** Dialog with all 46 chart types, grouped by family, marking which ones the current data can draw. */
export function TypeBrowser({ spec, datasetName, onClose, onUse }: TypeBrowserProps) {
  const [tab, setTab] = useState<BrowserTab>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ChartTypeV2>(spec.type);
  const fits = useMemo(() => new Map(fitAllTypes(spec).map((fit) => [fit.type, fit.fits])), [spec]);
  const recommended = useMemo(() => recommendedTypes(spec, 3), [spec]);
  const needle = query.trim().toLowerCase();
  const matches = (type: ChartTypeV2) =>
    !needle ||
    `${CHART_CATALOG[type].label} ${CHART_CATALOG[type].useWhen}`.toLowerCase().includes(needle);
  const families = tab === 'all' ? CHART_FAMILIES : [tab];
  const familyTypes = (family: ChartFamily) =>
    CHART_TYPES_V2.filter((type) => CHART_CATALOG[type].family === family && matches(type));
  const fitCount = (types: readonly ChartTypeV2[]) => types.filter((type) => fits.get(type)).length;
  const tile = (type: ChartTypeV2) => {
    const fit = fits.get(type) ?? false;
    return (
      <li key={type}>
        <button
          type="button"
          className="st-types-tile"
          aria-pressed={selected === type}
          disabled={!fit}
          title={fit ? CHART_CATALOG[type].useWhen : typeNeeds(type)}
          onClick={() => setSelected(type)}
        >
          <ChartThumb type={type} />
          <span>{CHART_CATALOG[type].label}</span>
          {!fit ? <span className="pl-body-s pl-faint">{typeNeeds(type)}</span> : null}
        </button>
      </li>
    );
  };
  return (
    <Dialog
      title="Chart types"
      subtitle={
        <span className="pl-mono-s">
          {datasetName} ·{' '}
          {profileColumns(spec.data)
            .map((column) => `${column.name} ${column.kind}`)
            .join(' · ')}
        </span>
      }
      onClose={onClose}
      width={920}
      footer={
        <>
          <span className="pl-body-s pl-muted">
            Switching keeps your data, notes and findings. No credits.
          </span>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onUse(selected)} disabled={!fits.get(selected)}>
            {`Use ${CHART_CATALOG[selected].label}`}
          </Button>
        </>
      }
    >
      <label className="st-types-search">
        <Search size={15} aria-hidden="true" />
        <input
          aria-label="Search chart types"
          placeholder={`Search ${CHART_TYPES_V2.length} types, e.g. “ranking” or “map”`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <Tabs
        label="Chart families"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'all', label: `All ${CHART_TYPES_V2.length}` },
          ...CHART_FAMILIES.map((family) => ({ value: family, label: SHORT_LABELS[family] })),
        ]}
      />
      {tab === 'all' && !needle ? (
        <section className="st-types-section" aria-label="Recommended for this data">
          <h3 className="pl-label-m">Recommended for this data</h3>
          <ol className="st-types-recommended">
            {recommended.map((type, i) => (
              <li key={type}>
                <button
                  type="button"
                  className="st-types-card"
                  aria-pressed={selected === type}
                  onClick={() => setSelected(type)}
                >
                  <ChartThumb type={type} />
                  <span className="pl-label-m">
                    {i + 1} {CHART_CATALOG[type].label}
                    {selected === type ? <Check size={14} aria-hidden="true" /> : null}
                  </span>
                  <span className="pl-body-s pl-muted">{CHART_CATALOG[type].useWhen}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {families.map((family) => {
        const types = familyTypes(family);
        if (types.length === 0) return null;
        const count = fitCount(types);
        return (
          <section
            key={family}
            className="st-types-section"
            aria-label={CHART_FAMILY_LABELS[family]}
          >
            <h3 className="pl-label-m">
              {CHART_FAMILY_LABELS[family]}{' '}
              <span
                className={count > 0 ? 'st-types-count' : 'pl-faint'}
              >{`${count} of ${types.length} fit`}</span>
            </h3>
            {count === 0 && tab !== 'all' ? (
              <div className="st-types-empty" role="note">
                <TriangleAlert size={15} aria-hidden="true" />
                <div>
                  <p className="pl-label-m">{`${CHART_FAMILY_LABELS[family]} charts need different columns`}</p>
                  <p className="pl-body-s pl-muted">
                    {`Upload a new version of ${datasetName} with the columns below. Your notes and theme carry over.`}
                  </p>
                </div>
              </div>
            ) : null}
            <ul className="st-types-grid">{types.map(tile)}</ul>
          </section>
        );
      })}
    </Dialog>
  );
}
