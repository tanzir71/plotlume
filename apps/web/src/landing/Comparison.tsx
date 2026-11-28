import { Check } from 'lucide-react';

import { GITHUB_URL } from '../components/PublicShell';
import { Container, SectionHeading } from '../design/ui';
import './comparison.css';

export const COMPARISON_TOOLS = ['Plotlume', 'Datawrapper', 'Flourish', 'Tako'] as const;

interface ComparisonRow {
  readonly label: string;
  /** Plotlume's cell; `strong` adds a check mark. */
  readonly ours: { readonly text: string; readonly strong: boolean };
  readonly others: readonly [string, string, string];
}

export const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    label: 'Prompt + your data → chart',
    ours: { text: 'Validated, declarative spec', strong: true },
    others: ['Manual editor', 'Assistant and MCP connector', 'Thin-Viz API'],
  },
  {
    label: 'Works in a GitHub README',
    ours: { text: 'SVG with light and dark', strong: true },
    others: ['PNG; SVG on Pro', 'Image export on paid plans', 'Image URL'],
  },
  {
    label: 'Charts work without the vendor',
    ours: { text: 'Open renderer and files', strong: true },
    others: ['Self-hosting on Enterprise', 'HTML export on Publisher', 'Hosted only'],
  },
  {
    label: 'Findings checked against your rows',
    ours: { text: 'Every number, every time', strong: true },
    others: ['—', '—', 'Answers from licensed data'],
  },
  {
    label: 'Raw rows stored',
    ours: { text: 'Never', strong: false },
    others: ['Stored with the chart', 'Stored with the chart', 'Own-data cards are public'],
  },
  {
    label: 'Chart types',
    ours: { text: '46, recommended for your columns', strong: true },
    others: ['Charts, maps and tables', '50+ templates', 'About 15 card components'],
  },
  {
    label: 'Scrollytelling',
    ours: { text: 'Not yet', strong: false },
    others: ['—', 'Publisher plan', '—'],
  },
  {
    label: 'Paid entry',
    ours: { text: '$9 credit pack', strong: false },
    others: ['$21 per user/mo', 'Quote or Canva Business', 'From $7 per 1k searches'],
  },
];

/** "Where Plotlume fits.": an honest comparison with the hosted tools. */
export function Comparison() {
  return (
    <section className="lp-comparison" id="compare" aria-labelledby="comparison-title">
      <Container>
        <SectionHeading
          id="comparison-title"
          title="Where Plotlume fits."
          lead="We’d rather you pick the right tool. Need scrollytelling or a full map editor today? Datawrapper and Flourish are the better choice. Publishing from code and agents is where we’re built to win."
        />
        <div className="lp-comparison-scroll pl-card">
          <table className="lp-comparison-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                {COMPARISON_TOOLS.map((tool) => (
                  <th
                    key={tool}
                    scope="col"
                    className={tool === 'Plotlume' ? 'is-ours' : undefined}
                  >
                    {tool}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td className="is-ours">
                    {row.ours.strong ? <Check size={14} aria-label="Yes" /> : null}
                    {row.ours.text}
                  </td>
                  {row.others.map((cell, i) => (
                    <td key={COMPARISON_TOOLS[i + 1]}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pl-body-s pl-faint lp-comparison-note">
          Competitor details from each vendor’s pricing and documentation pages, November 2026.{' '}
          <a href={`${GITHUB_URL}/issues`}>Corrections welcome on GitHub.</a>
        </p>
      </Container>
    </section>
  );
}
