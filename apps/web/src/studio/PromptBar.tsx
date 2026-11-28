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
