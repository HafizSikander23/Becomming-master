import React from 'react';
import { cn } from '../utils/format';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  customLogoUrl?: string | null;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  size = 'md',
  customLogoUrl,
  className,
}) => {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 54 : 38;

  if (customLogoUrl) {
    return (
      <div className={cn('flex items-center gap-3 select-none', className)}>
        <img
          src={customLogoUrl}
          alt="BECOMING Brand Logo"
          className="object-contain rounded-lg"
          style={{ width: iconSize, height: iconSize }}
        />
        {!compact && (
          <span
            className={cn(
              'font-serif-display font-semibold tracking-[0.26em] text-gold-gradient whitespace-nowrap',
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg'
            )}
          >
            BECOMING
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-3 select-none', className)}>
      {/* Gold script "B" with flowing wave lines */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="BECOMING monogram"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="becomingGoldGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE19C" />
            <stop offset="48%" stopColor="#F5A623" />
            <stop offset="100%" stopColor="#B8741A" />
          </linearGradient>
          <linearGradient id="becomingWaveGrad" x1="4" y1="36" x2="60" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFD27A" stopOpacity="0.25" />
            <stop offset="50%" stopColor="#F5A623" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFD27A" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Subtle circular halo */}
        <circle
          cx="32"
          cy="32"
          r="29"
          stroke="url(#becomingGoldGrad)"
          strokeWidth="1.25"
          strokeOpacity="0.4"
        />

        {/* Flowing wave lines echoing the brand mark */}
        <path
          d="M7 37C16 29 24 41 34 34C43 27.5 50 36 57 30"
          stroke="url(#becomingWaveGrad)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M10 43C19 36 27 46 37 39.5C45 34.5 51 40.5 56 36"
          stroke="url(#becomingWaveGrad)"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />

        {/* Script B */}
        <path
          d="M23 15.5C21.5 23 19.5 39 18.5 47.5M23 15.5C29.5 14 39.5 14.5 40.5 21.5C41.3 27.2 35.2 30.8 27.5 31.8C36.8 31.2 44.5 35.2 43.2 42.4C41.8 50 30.5 50.2 18.5 47.5"
          stroke="url(#becomingGoldGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 19.5C19.5 16.5 22 15.5 25 15.2"
          stroke="url(#becomingGoldGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      {!compact && (
        <div className="flex flex-col">
          <span
            className={cn(
              'font-serif-display font-semibold tracking-[0.26em] text-gold-gradient leading-none whitespace-nowrap',
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-[17px]'
            )}
          >
            BECOMING
          </span>
          {size === 'lg' && (
            <span className="mt-1.5 text-[11px] tracking-[0.24em] text-[var(--muted)] uppercase">
              Master Admin Portal
            </span>
          )}
        </div>
      )}
    </div>
  );
};
