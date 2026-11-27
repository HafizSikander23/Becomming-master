import React from 'react';
import { cn, getInitials } from '../../utils/format';

interface AvatarProps {
  name: string;
  initials?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  gold?: boolean;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  initials,
  size = 'md',
  gold = false,
  className,
}) => {
  const sizeClass = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-14 h-14 text-lg',
  }[size];

  const text = initials || getInitials(name);

  return (
    <div
      title={name}
      aria-label={name}
      className={cn(
        'rounded-full inline-flex items-center justify-center font-semibold shrink-0 select-none',
        sizeClass,
        gold
          ? 'bg-gold-gradient text-[#16120B]'
          : 'bg-[var(--elevated)] text-[#F5A623] border border-[#F5A623]/30',
        className
      )}
    >
      {text}
    </div>
  );
};
