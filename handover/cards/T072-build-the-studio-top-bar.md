# T072: Build the studio top bar

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T072 (build), phase 11 |
| Depends on | T071 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/StudioTopBar.tsx`, `apps/web/src/studio/studio-top-bar.css`, `apps/web/src/studio/StudioTopBar.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T072`):

1. `pnpm --filter @plotlume/web test src/studio/StudioTopBar.test.tsx` -> exit 0, output contains `Tests  3 passed (3)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/StudioTopBar.tsx apps/web/src/studio/studio-top-bar.css apps/web/src/studio/StudioTopBar.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The studio header shows the workspace and an editable chart name, the version tag, the save state, the credit balance link, the versions list and the Publish button.

## Context

Module web-studio. Pure component: all state comes from props.

## Contracts (do not modify)

```ts
// apps/web/src/components/Brand.tsx
export function BrandMark({ className }: { className?: string });
```

```ts
// apps/web/src/design/ui.tsx
export function Button({
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps);

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/studio/StudioTopBar.tsx` does not exist yet.
- `apps/web/src/studio/studio-top-bar.css` does not exist yet.
- `apps/web/src/studio/StudioTopBar.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/StudioTopBar.tsx` with exactly this content:

```tsx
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
```

2. Create `apps/web/src/studio/studio-top-bar.css` with exactly this content:

```css
.st-top {
  display: flex;
  align-items: center;
  gap: 16px;
  height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.st-top-brand {
  display: inline-flex;
  color: var(--pl-brand);
}
.st-top-crumbs {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
}
.st-top-crumbs strong {
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.st-top-crumbs input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--pl-brand);
  border-radius: var(--pl-radius-sm);
  background: var(--pl-surface);
  color: var(--pl-text);
  font: inherit;
}
.st-top-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}
.st-top-credits {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  color: var(--pl-text);
  font-size: 13px;
  text-decoration: none;
}
.st-top-versions {
  position: relative;
}
.st-top-versions summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  list-style: none;
  cursor: pointer;
}
.st-top-versions ol {
  position: absolute;
  top: 32px;
  right: 0;
  z-index: 30;
  display: grid;
  gap: 8px;
  min-width: 140px;
  margin: 0;
  padding: 12px;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow);
  list-style: none;
}

@media (max-width: 760px) {
  .st-top-crumbs .pl-body-s,
  .st-top-versions {
    display: none;
  }
}
.st-top-brand svg {
  width: 28px;
  height: 28px;
}
```

3. Create `apps/web/src/studio/StudioTopBar.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { StudioTopBar } from './StudioTopBar';

function renderBar(overrides: Partial<Parameters<typeof StudioTopBar>[0]> = {}) {
  const props = {
    workspace: 'acme',
    title: 'Weekly signups',
    version: 3,
    saved: true,
    credits: 842,
    onRename: vi.fn(),
    onPublish: vi.fn(),
    canPublish: true,
    ...overrides,
  };
  renderPage(<StudioTopBar {...props} />);
  return props;
}

describe('StudioTopBar', () => {
  it('shows the chart, version, save state and credits', () => {
    renderBar({ saved: false });
    expect(screen.getByText('Weekly signups')).toBeTruthy();
    expect(screen.getByText('v3 · draft')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Unsaved changes');
    expect(screen.getByRole('link', { name: /842/ }).getAttribute('href')).toBe('/app/billing');
    expect(screen.getByRole('list', { name: 'Versions' }).children).toHaveLength(3);
  });

  it('renames on Enter and publishes on click', () => {
    const props = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Rename chart' }));
    const input = screen.getByRole('textbox', { name: 'Chart name' });
    fireEvent.change(input, { target: { value: 'Signups' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onRename).toHaveBeenCalledWith('Signups');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(props.onPublish).toHaveBeenCalledTimes(1);
  });

  it('disables Publish when the chart cannot be published', () => {
    renderBar({ canPublish: false });
    expect((screen.getByRole('button', { name: 'Publish' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/StudioTopBar.tsx apps/web/src/studio/studio-top-bar.css apps/web/src/studio/StudioTopBar.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the chart, version, save state and credits" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the chart, version, save state and credits")
- WHEN the behaviour in "renames on Enter and publishes on click" is exercised THE SYSTEM SHALL do what that test asserts. (test: "renames on Enter and publishes on click")
- WHEN the behaviour in "disables Publish when the chart cannot be published" is exercised THE SYSTEM SHALL do what that test asserts. (test: "disables Publish when the chart cannot be published")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T072`.
The last line must be `GATE PASS T072`. On `GATE FAIL T072 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T072` prints `GATE PASS T072`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T072: Build the studio top bar
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
