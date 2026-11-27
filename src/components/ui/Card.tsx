import React from 'react';
import { cn } from '../../utils/format';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  hoverable = false,
  padding = 'md',
  className,
  children,
  ...props
}) => {
  const padClass = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-7',
  }[padding];

  return (
    <div
      className={cn(
        'rounded-[16px] bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]',
        hoverable && 'card-gold-hover cursor-pointer',
        padClass,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
