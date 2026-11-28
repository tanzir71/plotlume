# T076: Build the studio prompt bar

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T076 (build), phase 11 |
| Depends on | T075 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R16 |

**Create:** `apps/web/src/studio/PromptBar.tsx`, `apps/web/src/studio/prompt-bar.css`, `apps/web/src/studio/PromptBar.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T076`):

1. `pnpm --filter @plotlume/web test src/studio/PromptBar.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/studio/PromptBar.tsx apps/web/src/studio/prompt-bar.css apps/web/src/studio/PromptBar.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The prompt bar has the Flash/Pro switch, the input with the credit estimate, Send and suggestion chips, and blocks prompts with an out-of-credits notice when the balance is too low.

## Context

Module web-studio. Costs come from `CREDITS_PER_PROMPT` (T071).

## Contracts (do not modify)

```ts
// apps/web/src/design/ui.tsx
/** Segmented control (Figma "Segment"): one pressed button at a time. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'm',
}: {
  label: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'm' | 's';
});
```

```ts
// apps/web/src/studio/model.ts
export const CREDITS_PER_PROMPT: Readonly<Record<StudioMode, number>> = { flash: 1, pro: 4 };

export type StudioMode = 'flash' | 'pro';
```

## Current state

- `apps/web/src/studio/PromptBar.tsx` does not exist yet.
- `apps/web/src/studio/prompt-bar.css` does not exist yet.
- `apps/web/src/studio/PromptBar.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/studio/PromptBar.tsx` with exactly this content:

```tsx
import { Send, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Segmented } from '../design/ui';
import { CREDITS_PER_PROMPT, type StudioMode } from './model';
import './prompt-bar.css';

export interface PromptBarProps {
  mode: StudioMode;
  onMode: (mode: StudioMode) => void;
  credits: number;
  placeholder: string;
  suggestions: readonly string[];
  onSubmit: (prompt: string) => void;
}

/** Prompt input with the Flash/Pro switch, the credit estimate and suggestion chips. */
export function PromptBar({
  mode,
  onMode,
  credits,
  placeholder,
  suggestions,
  onSubmit,
}: PromptBarProps) {
  const [prompt, setPrompt] = useState('');
  const cost = CREDITS_PER_PROMPT[mode];
  const outOfCredits = credits < cost;
  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || outOfCredits) return;
    onSubmit(trimmed);
    setPrompt('');
  };
  return (
    <div className="st-prompt">
      {outOfCredits ? (
        <p className="st-prompt-empty" role="status">
          <TriangleAlert size={15} aria-hidden="true" />
          You’re out of credits. Inspector edits and exports stay free.
          <Link to="/app/billing">Buy credits</Link>
        </p>
      ) : null}
      <form
        className="st-prompt-row"
        onSubmit={(event) => {
          event.preventDefault();
          submit(prompt);
        }}
      >
        <Segmented
          label="Model"
          size="s"
          value={mode}
          onChange={onMode}
          options={[
            { value: 'flash', label: 'Flash' },
            { value: 'pro', label: 'Pro' },
          ]}
        />
        <div className="st-prompt-field">
          <input
            aria-label="Ask for a change"
            placeholder={placeholder}
            value={prompt}
            disabled={outOfCredits}
            onChange={(event) => setPrompt(event.target.value)}
          />
          <span className="pl-mono-s pl-faint">
            {outOfCredits ? `${credits} left` : `≈${cost} credit${cost === 1 ? '' : 's'}`}
          </span>
          <button
            type="submit"
            className="st-prompt-send"
            aria-label="Send"
            disabled={outOfCredits || !prompt.trim()}
          >
            <Send size={15} aria-hidden="true" />
          </button>
        </div>
      </form>
      {suggestions.length > 0 && !outOfCredits ? (
        <ul className="st-prompt-chips" aria-label="Suggestions">
          {suggestions.map((text) => (
            <li key={text}>
              <button type="button" onClick={() => submit(text)}>
                {text}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
```

2. Create `apps/web/src/studio/prompt-bar.css` with exactly this content:

```css
.st-prompt {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
}
.st-prompt-empty {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 10px;
  padding: 10px 14px;
  border-radius: var(--pl-radius-md);
  background: var(--pl-warning-soft);
  font-size: 13px;
}
.st-prompt-empty svg {
  color: var(--pl-warning);
}
.st-prompt-empty a {
  margin-left: auto;
  color: var(--pl-brand);
}
.st-prompt-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.st-prompt-field {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  height: 52px;
  padding: 0 8px 0 16px;
  border: 1px solid var(--pl-border-strong);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow);
}
.st-prompt-field input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--pl-text);
  font: inherit;
  font-size: 15px;
}
.st-prompt-send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--pl-radius-md);
  background: var(--pl-brand);
  color: var(--pl-on-brand);
  cursor: pointer;
}
.st-prompt-send:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.st-prompt-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}
.st-prompt-chips button {
  padding: 6px 12px;
  border: 1px solid var(--pl-border);
  border-radius: 999px;
  background: var(--pl-surface);
  color: var(--pl-text-2);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.st-prompt-chips button:hover {
  color: var(--pl-text);
}
```

3. Create `apps/web/src/studio/PromptBar.test.tsx` with exactly this content:

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderPage } from '../design/test-utils';
import { PromptBar } from './PromptBar';

describe('PromptBar', () => {
  it('submits typed prompts and suggestions with the credit estimate', () => {
    const onSubmit = vi.fn();
    const onMode = vi.fn();
    renderPage(
      <PromptBar
        mode="pro"
        onMode={onMode}
        credits={842}
        placeholder="Ask"
        suggestions={['Show as bars']}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByText('≈4 credits')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Ask for a change' }), {
      target: { value: 'Make it a KPI' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith('Make it a KPI');
    fireEvent.click(screen.getByRole('button', { name: 'Show as bars' }));
    expect(onSubmit).toHaveBeenCalledWith('Show as bars');
    fireEvent.click(screen.getByRole('button', { name: 'Flash' }));
    expect(onMode).toHaveBeenCalledWith('flash');
  });

  it('blocks prompts when credits run out', () => {
    const onSubmit = vi.fn();
    renderPage(
      <PromptBar
        mode="flash"
        onMode={vi.fn()}
        credits={0}
        placeholder="Ask"
        suggestions={['Show as bars']}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByRole('status').textContent).toContain('You’re out of credits');
    expect(screen.getByRole('link', { name: 'Buy credits' }).getAttribute('href')).toBe(
      '/app/billing',
    );
    expect(
      (screen.getByRole('textbox', { name: 'Ask for a change' }) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(screen.getByText('0 left')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Show as bars' })).toBeNull();
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/PromptBar.tsx apps/web/src/studio/prompt-bar.css apps/web/src/studio/PromptBar.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "submits typed prompts and suggestions with the credit estimate" is exercised THE SYSTEM SHALL do what that test asserts. (test: "submits typed prompts and suggestions with the credit estimate")
- WHEN the behaviour in "blocks prompts when credits run out" is exercised THE SYSTEM SHALL do what that test asserts. (test: "blocks prompts when credits run out")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T076`.
The last line must be `GATE PASS T076`. On `GATE FAIL T076 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T076` prints `GATE PASS T076`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T076: Build the studio prompt bar
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
