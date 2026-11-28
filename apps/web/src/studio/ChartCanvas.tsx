import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { TriangleAlert } from 'lucide-react';

import { PortableChart } from '../components/PortableChart';
import { Button, FindingItem, Tag } from '../design/ui';
import type { StudioFinding } from './model';
import './chart-canvas.css';

export interface ChartCanvasProps {
  spec: ChartSpecV2;
  findings: readonly StudioFinding[];
  theme: 'light' | 'dark';
  onRegenerate: () => void;
  onAcceptCorrection: (index: number) => void;
  onRemoveFinding: (index: number) => void;
}

/** The chart card in the middle of the studio, with its findings and the flagged-finding review. */
export function ChartCanvas({
  spec,
  findings,
  theme,
  onRegenerate,
  onAcceptCorrection,
  onRemoveFinding,
}: ChartCanvasProps) {
  const verified = findings.filter((finding) => finding.status === 'verified').length;
  const flaggedIndex = findings.findIndex((finding) => finding.status === 'flagged');
  const flagged = flaggedIndex >= 0 ? findings[flaggedIndex]! : null;
  return (
    <div className="st-canvas pl-card" data-theme={theme}>
      <PortableChart spec={spec} theme={theme} width={760} height={420} idPrefix="studio" />
      <section className="st-canvas-findings" aria-label="Findings">
        <div className="st-canvas-findings-head">
          <h2 className="pl-label-m">Findings</h2>
          {findings.length > 0 ? (
            <Tag
              tone={verified === findings.length ? 'positive' : 'warning'}
            >{`${verified} of ${findings.length} verified`}</Tag>
          ) : null}
          <Button variant="ghost" size="s" onClick={onRegenerate}>
            Regenerate
          </Button>
        </div>
        {findings.length === 0 ? (
          <p className="pl-body-s pl-muted">
            No findings yet. The generator writes them when it makes the chart.
          </p>
        ) : (
          <ol className="st-canvas-list">
            {findings.map((finding, i) => (
              <FindingItem
                key={finding.text}
                index={i + 1}
                text={finding.text}
                receipt={finding.receipt}
                status={finding.status}
              />
            ))}
          </ol>
        )}
        {flagged ? (
          <div className="st-canvas-flag" role="alert">
            <p className="pl-label-m">
              <TriangleAlert size={15} aria-hidden="true" /> One finding didn’t match your data
            </p>
            <p className="pl-body-s pl-muted">
              It’s hidden from embeds and exports until you choose what to do.
            </p>
            <div className="st-canvas-flag-actions">
              {flagged.correction ? (
                <Button size="s" onClick={() => onAcceptCorrection(flaggedIndex)}>
                  Use the correct number
                </Button>
              ) : null}
              <Button size="s" variant="secondary" onClick={() => onRemoveFinding(flaggedIndex)}>
                Remove finding
              </Button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
