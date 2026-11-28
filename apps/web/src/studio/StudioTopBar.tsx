import { History, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { BrandMark } from '../components/Brand';
import { Button, Tag } from '../design/ui';
import './studio-top-bar.css';

export interface StudioTopBarProps {
  workspace: string;
  title: string;
  version: number;
  saved: boolean;
  credits: number;
  onRename: (title: string) => void;
  onPublish: () => void;
  canPublish: boolean;
}

/** Studio header: workspace and editable title, version, credits, versions list and Publish. */
export function StudioTopBar({
  workspace,
  title,
  version,
  saved,
  credits,
  onRename,
  onPublish,
  canPublish,
}: StudioTopBarProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const commit = () => {
    onRename(draft);
    setEditing(false);
  };
  return (
    <header className="st-top">
      <Link to="/app/charts" className="st-top-brand" aria-label="All charts">
        <BrandMark className="brand-mark" />
      </Link>
      <nav className="st-top-crumbs" aria-label="Chart">
        <span className="pl-muted">{workspace}</span>
        <span className="pl-faint">/</span>
        {editing ? (
          <input
            aria-label="Chart name"
            value={draft}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit();
              if (event.key === 'Escape') setEditing(false);
            }}
          />
        ) : (
          <>
            <strong>{title}</strong>
            <button
              type="button"
              className="pl-icon-btn"
              aria-label="Rename chart"
              onClick={() => {
                setDraft(title);
                setEditing(true);
              }}
            >
              <Pencil size={14} aria-hidden="true" />
            </button>
          </>
        )}
        <Tag>{`v${version} · draft`}</Tag>
        <span className="pl-body-s pl-faint" role="status">
          {saved ? 'Saved' : 'Unsaved changes'}
        </span>
      </nav>
      <div className="st-top-actions">
        <Link to="/app/billing" className="st-top-credits">
          <span className="pl-mono-m">{credits.toLocaleString('en-US')}</span>
          <span className="pl-faint">credits</span>
        </Link>
        <details className="st-top-versions">
          <summary>
            <History size={15} aria-hidden="true" /> Versions
          </summary>
          <ol aria-label="Versions">
            {Array.from({ length: version }, (_, i) => version - i).map((n) => (
              <li key={n} className="pl-mono-s">
                v{n}
                {n === version ? ' · current' : ''}
              </li>
            ))}
          </ol>
        </details>
        <Button size="s" onClick={onPublish} disabled={!canPublish}>
          Publish
        </Button>
      </div>
    </header>
  );
}
