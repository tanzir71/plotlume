import { Check, Lock, ShieldCheck, TriangleAlert } from 'lucide-react';

import { SIGNUPS_ROWS } from '../design/samples';
import { Container, FindingItem } from '../design/ui';
import './receipts.css';

const POINTS = [
  {
    icon: ShieldCheck,
    title: 'Recomputed, not trusted',
    text: 'Each finding links to the rows and columns it came from. Failed checks never reach an embed.',
  },
  {
    icon: TriangleAlert,
    title: 'Misleading-chart checks',
    text: 'Truncated baselines, partial periods and crowded pies are flagged before you publish.',
  },
  {
    icon: Lock,
    title: 'Your rows stay yours',
    text: 'Prompts and raw data are processed in memory and never stored. Delete a chart and its data goes with it.',
  },
] as const;

const NOTES: Readonly<Record<number, string>> = { 13: 'week before', 14: 'launch week' };

/** "Every finding has a receipt.": a finding traced to the rows and the server-side check. */
export function Receipts() {
  const rows = [12, 13, 14, 15].map((n) => ({ n, row: SIGNUPS_ROWS[n - 1]! }));
  return (
    <section className="lp-receipts" aria-labelledby="receipts-title">
      <Container className="lp-receipts-grid">
        <div>
          <h2 id="receipts-title" className="pl-display-m">
            Every finding has a receipt.
          </h2>
          <p className="pl-body-l lp-receipts-lead">
            The model proposes a plan. The server runs it, recomputes every number in every
            sentence, and drops anything that doesn’t match your rows. What ships is checked, not
            guessed.
          </p>
          <ul className="lp-receipts-points">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="lp-receipts-icon">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="pl-label-m">{title}</h3>
                  <p className="pl-body-s pl-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="lp-receipt-card pl-card">
          <ol className="lp-receipt-finding">
            <FindingItem
              index={2}
              text="Launch week hit 1,084, up 69% on the week before."
              receipt="rows 13, 14 · signups · recomputed"
            />
          </ol>
          <div className="lp-receipt-table">
            <div className="lp-receipt-table-head pl-mono-s">
              <span>data/signups.csv</span>
              <span className="pl-faint">rows 12–15 of 26</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>row</th>
                  <th>week_of</th>
                  <th>signups</th>
                  <th>
                    <span className="sr-only">note</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ n, row }) => (
                  <tr key={n} className={NOTES[n] ? 'is-cited' : undefined}>
                    <td>{n}</td>
                    <td>{String(row['week_of'])}</td>
                    <td>{Number(row['signups']).toLocaleString('en-US')}</td>
                    <td>{NOTES[n] ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lp-receipt-check pl-mono-s">
            <p>
              <span className="pl-faint">check</span> 1,084 ÷ 640 − 1 = 0.694 → “up 69%”
              <span className="lp-receipt-match">
                <Check size={13} aria-hidden="true" /> match
              </span>
            </p>
            <p className="pl-body-s pl-faint">
              Deterministic: the check runs on the server, without a model.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
