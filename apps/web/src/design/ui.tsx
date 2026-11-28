import { Check, Copy, TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/**
 * Plotlume design primitives (Figma "01 Foundations"). Planner-owned and frozen: pages compose
 * these with the .pl-* classes from tokens.css and ui.css instead of styling buttons, tags,
 * code windows, tabs or dialogs themselves.
 */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'm' | 's';

function buttonClass(variant: ButtonVariant, size: ButtonSize, extra?: string): string {
  return ['pl-btn', `pl-btn-${variant}`, `pl-btn-${size}`, extra].filter(Boolean).join(' ');
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon drawn after the label (for example <ArrowRight />). */
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {children}
      {icon}
    </button>
  );
}

export interface ButtonLinkProps {
  /** In-app route (react-router). */
  to?: string;
  /** External or same-page URL. Used when `to` is not set. */
  href?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({
  to,
  href,
  variant = 'primary',
  size = 'm',
  icon,
  className,
  children,
}: ButtonLinkProps) {
  const cls = buttonClass(variant, size, className);
  if (to !== undefined) {
    return (
      <Link to={to} className={cls}>
        {children}
        {icon}
      </Link>
    );
  }
  return (
    <a href={href} className={cls}>
      {children}
      {icon}
    </a>
  );
}

export type TagTone = 'neutral' | 'brand' | 'positive' | 'warning' | 'danger';

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode }) {
  return <span className={`pl-tag pl-tag-${tone}`}>{children}</span>;
}

/** Copies `text` to the clipboard; the label turns into "Copied" for two seconds. */
export function CopyButton({
  text,
  label = 'Copy',
  iconOnly = false,
}: {
  text: string;
  label?: string;
  iconOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const name = copied ? 'Copied' : label;
  return (
    <button
      type="button"
      className={iconOnly ? 'pl-icon-btn' : 'pl-btn pl-btn-secondary pl-btn-s'}
      onClick={() => void copy()}
      aria-label={name}
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {iconOnly ? null : name}
    </button>
  );
}

export type CodeLanguage = 'html' | 'json' | 'yaml' | 'shell' | 'text';
export type TokenKind =
  'plain' | 'key' | 'string' | 'number' | 'tag' | 'punct' | 'comment' | 'flag';
export interface CodeToken {
  readonly text: string;
  readonly kind: TokenKind;
}

const RULES: Record<Exclude<CodeLanguage, 'text'>, readonly [RegExp, TokenKind][]> = {
  json: [
    [/^"(?:[^"\\]|\\.)*"(?=\s*:)/, 'key'],
    [/^"(?:[^"\\]|\\.)*"/, 'string'],
    [/^-?\d+(?:\.\d+)?/, 'number'],
    [/^(?:true|false|null)\b/, 'number'],
    [/^[{}[\],:]/, 'punct'],
  ],
  html: [
    [/^<\/?[a-zA-Z][\w-]*/, 'tag'],
    [/^\/?>/, 'tag'],
    [/^"[^"]*"/, 'string'],
    [/^[a-zA-Z-]+(?==)/, 'plain'],
    [/^=/, 'punct'],
  ],
  yaml: [
    [/^#.*/, 'comment'],
    [/^\$\{\{[^}]*\}\}/, 'number'],
    [/^"[^"]*"/, 'string'],
    [/^\[[^\]]*\]/, 'number'],
    [/^[\w.-]+(?=:)/, 'key'],
    [/^-(?=\s)/, 'key'],
    [/^:/, 'punct'],
  ],
  shell: [
    [/^--?[a-zA-Z][\w-]*/, 'flag'],
    [/^"[^"]*"/, 'string'],
    [/^\$(?=\s)/, 'punct'],
  ],
};

/** Splits one line of code into colored tokens. Deterministic; no external highlighter. */
export function tokenizeLine(line: string, language: CodeLanguage): CodeToken[] {
  if (language === 'text') return [{ text: line, kind: 'plain' }];
  const rules = RULES[language];
  const out: CodeToken[] = [];
  let rest = line;
  let plain = '';
  while (rest.length > 0) {
    let matched = false;
    for (const [pattern, kind] of rules) {
      const match = pattern.exec(rest);
      if (match && match[0].length > 0) {
        if (plain) out.push({ text: plain, kind: 'plain' });
        plain = '';
        out.push({ text: match[0], kind });
        rest = rest.slice(match[0].length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      plain += rest[0];
      rest = rest.slice(1);
    }
  }
  if (plain) out.push({ text: plain, kind: 'plain' });
  return out;
}

export interface CodeBlockProps {
  /** File name in the window header, for example "index.html". */
  filename: string;
  code: string;
  language: CodeLanguage;
  /** Icon before the file name. */
  icon?: ReactNode;
  /** Text after the file name, right-aligned before the copy button. */
  meta?: ReactNode;
  copy?: boolean;
  className?: string;
}

/** Code window: header with file name and copy button, then highlighted, non-wrapping code. */
export function CodeBlock({
  filename,
  code,
  language,
  icon,
  meta,
  copy = true,
  className,
}: CodeBlockProps) {
  return (
    <figure className={['pl-code', className].filter(Boolean).join(' ')}>
      <figcaption className="pl-code-head">
        <span className="pl-code-file">
          {icon}
          {filename}
        </span>
        {meta ? <span className="pl-code-meta">{meta}</span> : null}
        {copy ? <CopyButton text={code} label={`Copy ${filename}`} iconOnly /> : null}
      </figcaption>
      <pre className="pl-code-body">
        <code>
          {code.split('\n').map((line, i) => (
            <span className="pl-code-line" key={i}>
              {tokenizeLine(line, language).map((token, j) =>
                token.kind === 'plain' ? (
                  <span key={j}>{token.text}</span>
                ) : (
                  <span key={j} className={`pl-tk-${token.kind}`}>
                    {token.text}
                  </span>
                ),
              )}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
  readonly disabled?: boolean;
}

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
}) {
  return (
    <div className={`pl-segment pl-segment-${size}`} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Underlined tabs (Figma "Tab"). The panel is rendered by the caller. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="pl-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          disabled={tab.disabled}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export type CheckTone = 'positive' | 'warning' | 'muted';

/** List item with a check (positive), a warning triangle, or a cross (muted). */
export function CheckItem({
  tone = 'positive',
  children,
}: {
  tone?: CheckTone;
  children: ReactNode;
}) {
  const icon =
    tone === 'positive' ? (
      <Check size={16} aria-hidden="true" />
    ) : tone === 'warning' ? (
      <TriangleAlert size={16} aria-hidden="true" />
    ) : (
      <X size={16} aria-hidden="true" />
    );
  return (
    <li className={`pl-check pl-check-${tone}`}>
      {icon}
      <span>{children}</span>
    </li>
  );
}

export function CheckList({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={['pl-checklist', className].filter(Boolean).join(' ')}>{children}</ul>;
}

/** Numbered finding with its receipt line (Figma "Finding"). */
export function FindingItem({
  index,
  text,
  receipt,
  status = 'verified',
}: {
  index: number;
  text: ReactNode;
  receipt: string;
  status?: 'verified' | 'flagged';
}) {
  return (
    <li className={`pl-finding pl-finding-${status}`}>
      <span className="pl-finding-index" aria-hidden="true">
        {index}
      </span>
      <div>
        <p className="pl-finding-text">{text}</p>
        <p className="pl-finding-receipt pl-mono-s">
          {status === 'verified' ? (
            <Check size={12} aria-hidden="true" />
          ) : (
            <TriangleAlert size={12} aria-hidden="true" />
          )}
          {receipt}
        </p>
      </div>
    </li>
  );
}

/** Big number with a caption, as in "14 runs". */
export function Stat({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="pl-stat">
      <span className="pl-stat-value">{value}</span>
      <span className="pl-stat-label">{label}</span>
    </div>
  );
}

/** Switch (role="switch"). */
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="pl-toggle"
      onClick={() => onChange(!checked)}
    >
      <span className="pl-toggle-knob" />
    </button>
  );
}

/** A switch with its label shown next to it; clicking the text flips the switch. */
export function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="pl-toggle-field">
      <Toggle label={label} checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

/** Modal dialog with a title row, scrolling body and optional footer. Escape and the close button call onClose. */
export function Dialog({
  title,
  subtitle,
  onClose,
  footer,
  width = 760,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  width?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="pl-dialog-backdrop">
      <div
        className="pl-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        tabIndex={-1}
        ref={ref}
        style={{ maxWidth: width }}
      >
        <header className="pl-dialog-head">
          <div>
            <h2 className="pl-h3">{title}</h2>
            {subtitle ? <p className="pl-body-s pl-muted">{subtitle}</p> : null}
          </div>
          <button type="button" className="pl-icon-btn" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="pl-dialog-body">{children}</div>
        {footer ? <footer className="pl-dialog-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={['pl-container', className].filter(Boolean).join(' ')}>{children}</div>;
}

/** Section heading: a two-line title (split on "\n") with an optional lead paragraph beside it. */
export function SectionHeading({
  title,
  lead,
  id,
}: {
  title: string;
  lead?: ReactNode;
  id?: string;
}) {
  const lines = title.split('\n');
  return (
    <div className="pl-section-heading">
      <h2 className="pl-display-m" id={id}>
        {lines.map((line, i) => (
          <span key={i}>
            {line}
            {i < lines.length - 1 ? <br /> : null}
          </span>
        ))}
      </h2>
      {lead ? <p className="pl-body-m pl-muted pl-section-lead">{lead}</p> : null}
    </div>
  );
}
