import React from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <svg
        width="88"
        height="88"
        viewBox="0 0 88 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-5 text-[var(--muted)]"
        aria-hidden="true"
      >
        <circle cx="44" cy="44" r="38" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x="24" y="28" width="40" height="32" rx="8" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.75" fill="currentColor" fillOpacity="0.06" />
        <path d="M24 38H64" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d="M33 48H55" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M38 54H50" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <h4 className="text-lg font-semibold tracking-tight text-[var(--text)]">{title}</h4>
      <p className="mt-1.5 text-sm text-[var(--muted)] max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
};
