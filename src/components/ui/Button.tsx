import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  children,
  className,
  disabled,
  onClick,
  type = 'button',
  ...props
}) => {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (variant === 'primary' && !disabled && !loading) {
      const rect = e.currentTarget.getBoundingClientRect();
      const sizePx = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - sizePx / 2;
      const y = e.clientY - rect.top - sizePx / 2;
      const id = Date.now();
      setRipples((prev) => [...prev, { id, x, y, size: sizePx }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 600);
    }
    onClick?.(e);
  };

  const sizeClasses = {
    sm: 'h-9 px-3.5 text-xs gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
    lg: 'h-11 px-5 text-sm gap-2',
  }[size];

  const variantClasses = {
    primary:
      'bg-gold-gradient text-[#16120B] font-semibold shadow-sm hover:brightness-105 hover:shadow-[0_6px_24px_rgba(245,166,35,0.28)] border border-[#FFD27A]/30',
    secondary:
      'bg-[var(--elevated)] text-[var(--text)] border border-[var(--border)] hover:border-[#F5A623]/50 hover:bg-[var(--elevated)]/80 font-medium',
    ghost:
      'bg-transparent text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)]/80 font-medium',
    danger:
      'bg-[#FF5C6C]/12 text-[#FF5C6C] border border-[#FF5C6C]/30 hover:bg-[#FF5C6C]/20 font-medium',
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={handleClick}
      className={cn(
        'relative overflow-hidden inline-flex items-center justify-center rounded-[10px] whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:pointer-events-none select-none',
        sizeClasses,
        variantClasses,
        className
      )}
      {...props}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="btn-ripple"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
        />
      ))}
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};
