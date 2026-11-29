import React from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Tessic-style northeast arrow on CTAs */
  withArrow?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  withArrow = false,
  children,
  className,
  disabled,
  onClick,
  type = 'button',
  ...props
}) => {
  const sizeClasses = {
    sm: 'h-9 px-4 text-xs gap-1.5',
    md: 'h-10 px-5 text-sm gap-2',
    lg: 'h-12 px-6 text-sm gap-2',
  }[size];

  const variantClasses = {
    primary:
      'bg-[var(--primary)] text-[#16120B] font-semibold hover:bg-[var(--primary-hover)] border border-[#FFD27A]/35 shadow-[0_1px_2px_rgba(20,20,20,0.08)]',
    secondary:
      'bg-transparent text-[var(--text)] border border-[var(--border)] hover:bg-[var(--elevated)] font-medium',
    ghost:
      'bg-transparent text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] font-medium border border-transparent',
    danger:
      'bg-[color-mix(in_srgb,var(--status-danger)_12%,transparent)] text-[var(--status-danger)] border border-[color-mix(in_srgb,var(--status-danger)_28%,transparent)] hover:bg-[color-mix(in_srgb,var(--status-danger)_18%,transparent)] font-medium',
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center rounded-full whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:pointer-events-none select-none',
        sizeClasses,
        variantClasses,
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && (rightIcon || withArrow) && (
        <span className="shrink-0">{rightIcon ?? <ArrowUpRight className="w-3.5 h-3.5" />}</span>
      )}
    </button>
  );
};
