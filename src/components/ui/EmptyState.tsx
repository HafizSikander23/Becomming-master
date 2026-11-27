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
        className="mb-5"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="emptyGold" x1="10" y1="10" x2="78" y2="78" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFD27A" />
            <stop offset="50%" stopColor="#F5A623" />
            <stop offset="100%" stopColor="#B8741A" />
          </linearGradient>
        </defs>
        <circle cx="44" cy="44" r="38" stroke="url(#emptyGold)" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x="24" y="28" width="40" height="32" rx="8" stroke="url(#emptyGold)" strokeWidth="1.75" fill="#F5A623" fillOpacity="0.06" />
        <path d="M24 38H64" stroke="url(#emptyGold)" strokeOpacity="0.4" strokeWidth="1.5" />
        <path d="M33 48H55" stroke="url(#emptyGold)" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M38 54H50" stroke="url(#emptyGold)" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <h4 className="font-serif-display text-lg font-semibold text-[var(--text)]">{title}</h4>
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
