import type { SVGProps } from 'react';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M7 27V5h9.2c5.4 0 8.8 3.2 8.8 8.1 0 4.7-3.2 7.9-8.2 7.9h-3.2" />
      <path d="M12.5 9.2v17.6M17.5 12.5v7" />
    </svg>
  );
}

export function FindingMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M3 17l5-5 4 3 7-8" />
      <path d="M15 7h4v4" />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="wordmark">
      <BrandMark className="brand-mark" />
      {compact ? null : <span>Plotlume</span>}
    </span>
  );
}
