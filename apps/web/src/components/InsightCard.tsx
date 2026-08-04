import type { ChartSpecV1, ThemeTokens } from '@plotlume/contracts';
import type { ReactNode } from 'react';

import { FindingMark, Wordmark } from './Brand';
import { ChartRenderer } from './ChartRenderer';
import { themeTokenStyle } from '../theme/themeTokens';

export interface Finding {
  title?: string;
  body: string;
}

interface InsightCardProps {
  spec: ChartSpecV1;
  title?: string;
  summary: string;
  findings: Finding[];
  source?: string;
  actions?: ReactNode;
  compact?: boolean;
  theme?: ThemeTokens | null;
}

export function InsightCard({
  spec,
  title,
  summary,
  findings,
  source = 'customer data',
  actions,
  compact = false,
  theme,
}: InsightCardProps) {
  return (
    <article
      className={`insight-card ${compact ? 'is-compact' : ''}`}
      style={themeTokenStyle(theme)}
    >
      <header className="insight-header">
        <h2>{title ?? spec.title}</h2>
        {actions ? <div className="insight-actions">{actions}</div> : null}
      </header>
      <ChartRenderer spec={spec} compact={compact} />
      <p className="insight-summary">{summary}</p>
      <ul className="findings-list">
        {findings.slice(0, 5).map((finding) => (
          <li key={`${finding.title ?? ''}-${finding.body}`}>
            <span className="finding-icon">
              <FindingMark />
            </span>
            <span>
              {finding.title ? <strong>{finding.title}</strong> : null}
              <span>{finding.body}</span>
            </span>
          </li>
        ))}
      </ul>
      <footer className="insight-footer">
        <span>Source: {source}</span>
        <Wordmark />
      </footer>
    </article>
  );
}
